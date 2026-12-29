(() => {
const { getStoryId } = AllReactsAPI;
let recentValues = [];
let lastReactStoryAt = 0;
let recentChanged = false;
let picker;
let anchor;
let slot;
let rail;
let trackingUntil = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let frame;
let activePath;
const observedToolbars = new Set();
const toolbarResize = new ResizeObserver(scheduleSync);

function findReactions() {
    const toolbars = document.querySelectorAll('[role="dialog"][aria-label] [role="toolbar"]');
    for (const toolbar of toolbars) {
        if (!observedToolbars.has(toolbar)) {
            toolbarResize.observe(toolbar);
            observedToolbars.add(toolbar);
        }
        if (toolbar.closest('[aria-hidden="true"]')) continue;
        const buttons = toolbar.querySelectorAll('[role="button"][aria-label]');
        if (buttons.length < 5 || !toolbar.querySelector('canvas, img')) continue;
        const button = buttons[buttons.length - 1];
        // The outer hit target includes padding and a tooltip. Follow the icon box.
        const last = button.firstElementChild?.querySelector('canvas, img') ? button.firstElementChild : button;
        const rect = last.getBoundingClientRect();
        if (rect.width && rect.height && rect.top < innerHeight && rect.bottom > 0 &&
            rect.right > 0 && rect.left < innerWidth) return last;
    }
    // Older viewer without toolbar roles.
    const row = document.querySelector('.x11lhmoz.xsdox4t.xtuxyv6 .x78zum5.xl56j7k');
    const rect = row?.getBoundingClientRect();
    return rect?.width && rect.height ? row : null;
}

function syncPicker() {
    frame = null;
    for (const toolbar of observedToolbars) {
        if (!toolbar.isConnected || !location.pathname.startsWith('/stories/')) {
            toolbarResize.unobserve(toolbar);
            observedToolbars.delete(toolbar);
        }
    }
    const previous = anchor;
    anchor = location.pathname.startsWith('/stories/') && findReactions();
    if (activePath !== location.pathname || !anchor) {
        if (activePath !== location.pathname) resetFeedback();
        picker?.close();
        picker?.root.remove();
        activePath = location.pathname;
    }
    if (previous !== anchor) {
        slot?.removeAttribute('data-allreacts-slot');
        rail?.style.removeProperty('--ar-fit');
        rail?.removeAttribute('data-allreacts-fit');
        rail = null;
        slot = null;
        if (anchor) {
            rail = anchor.closest('[role="toolbar"]') || anchor;
            const dialog = anchor.closest('[role="dialog"]');
            slot = dialog?.parentElement || anchor;
            for (let parent = slot, i = 0; parent && i < 5 && parent !== document.body; i++, parent = parent.parentElement) {
                if (parent.parentElement?.querySelector('[role="textbox"]') && !parent.querySelector('[role="textbox"]') &&
                    getComputedStyle(parent.parentElement).display.includes('flex')) {
                    slot = parent;
                    break;
                }
            }
            if (slot === document.body) slot = null;
            // Identify the viewer center without changing Facebook’s flex layout.
            if (slot?.parentElement?.querySelector('[role="textbox"]') &&
                getComputedStyle(slot.parentElement).display.includes('flex')) {
                slot.setAttribute('data-allreacts-slot', '');
            }
            trackingUntil = performance.now() + 650;
        }
    }
    if (!anchor) {
        strip?.remove();
        restoreNativeIcons();
        feedbackObserver.disconnect();
        return;
    }
    picker ??= loadModal();
    const { root } = picker;
    if (!root.isConnected) document.body.append(root);
    placePicker();
    syncFeedback();
}

let placementFrame;
function placePicker() {
    cancelAnimationFrame(placementFrame);
    if (!anchor?.isConnected) return;
    const { root } = picker;
    const rect = anchor.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const size = Math.min(39, Math.max(30, anchor.offsetHeight));
    const gap = 7;
    let right = rect.right;
    // A flex item with extra padding can wrap the entire reply field. Only
    // scale the reaction rail visually when the button would leave the viewport.
    const railLeft = rail.getBoundingClientRect().left;
    const scale = Number(rail.style.getPropertyValue('--ar-fit')) || 1;
    const width = (rect.right - railLeft) / scale;
    const available = innerWidth - railLeft - gap - size - 6;
    const fit = width > 0 ? Math.max(.5, Math.min(1, available / width)) : 1;
    if (Math.abs(fit - scale) > .001) {
        rail.style.setProperty('--ar-fit', String(fit));
        rail.toggleAttribute('data-allreacts-fit', fit < 1);
        right = railLeft + width * fit;
    }
    const left = Math.min(right + gap, innerWidth - size - 4);
    const y = rect.top + (rect.height - size) / 2;
    const menuLeft = Math.max(8, Math.min(left + size - 360, innerWidth - 368));
    root.style.left = left + 'px';
    root.style.top = y + 'px';
    root.style.setProperty('--ar-size', size + 'px');
    root.style.setProperty('--menu-height', Math.max(0, y - 18) + 'px');
    root.style.setProperty('--menu-right', (left + size - menuLeft - Math.min(360, innerWidth - 16)) + 'px');
    if (performance.now() < trackingUntil) placementFrame = requestAnimationFrame(placePicker);
}

function trackMotion(event) {
    if (!anchor || !event.target.contains(anchor)) return;
    trackingUntil = performance.now() + 600;
    placePicker();
}
document.addEventListener('transitionrun', trackMotion, true);
document.addEventListener('animationstart', trackMotion, true);
document.addEventListener('transitionend', trackMotion, true);
document.addEventListener('animationend', trackMotion, true);

function scheduleSync() {
    if (!frame && (observedToolbars.size || picker?.root.isConnected || location.pathname.startsWith('/stories/'))) {
        frame = requestAnimationFrame(syncPicker);
    }
}

// Scroll updates inside the picker and unrelated feed renders need no repositioning.
const observer = new MutationObserver(records => {
    if (anchor?.isConnected && picker?.root.isConnected &&
        records.every(record => !record.target.contains(anchor))) return;
    scheduleSync();
});
function watchViewer() {
    observer.disconnect();
    if (location.pathname.startsWith('/stories/')) {
        observer.observe(document, {
            childList: true, subtree: true, attributes: true, attributeFilter: ['aria-hidden']
        });
    }
    scheduleSync();
}
window.addEventListener('resize', scheduleSync);
window.addEventListener('popstate', watchViewer);
if (window.navigation) {
    window.navigation.addEventListener('currententrychange', watchViewer);
} else {
    // Older browsers may only signal pushState through changes to the page.
    let lastPath = location.pathname;
    new MutationObserver(() => {
        if (lastPath === location.pathname) return;
        lastPath = location.pathname;
        watchViewer();
    }).observe(document, { childList: true, subtree: true });
}
watchViewer();

function watchUpdates(button) {
    function render(release) {
        button.querySelector('.update-badge')?.remove();
        if (!release?.available || release.latest === extension.runtime.getManifest().version) return;
        const badge = document.createElement('span');
        badge.className = 'update-badge';
        badge.title = 'AllReacts v' + release.latest + ' available in the extension popup';
        button.append(badge);
    }
    extension.storage.local.get('release').then(({ release }) => render(release));
    extension.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;
        if (changes.release) render(changes.release.newValue);
        if (changes.recentValues) {
            recentValues = changes.recentValues.newValue || [];
            recentChanged = true;
        }
    });
}

async function loadHistory() {
    const saved = await extension.storage.local.get('recentValues');
    if (Array.isArray(saved.recentValues)) return saved.recentValues;
    // Import only emoji values from the previous version, never URLs or names.
    let values = [];
    try {
        const legacy = JSON.parse(localStorage.getItem('emojiHistory'));
        if (Array.isArray(legacy)) values = legacy.slice(0, 30).map(item => item?.value)
            .filter(value => typeof value === 'string' && value.length < 64);
    } catch { /* Malformed or unavailable legacy storage. */ }
    await extension.storage.local.set({ recentValues: values });
    return values;
}

function loadModal() {
    let data, positions, categories, allEmojis, pending, byValue;
    const recent = () => recentValues.map(value => byValue.get(value)).filter(Boolean);
    async function loadData() {
        const json = async file => {
            const response = await fetch(extension.runtime.getURL('data/' + file));
            if (!response.ok) throw new Error('Cannot load ' + file);
            return response.json();
        };
        [data, positions, recentValues] = await Promise.all([
            json('emojis.json'), json('positions.json'), loadHistory().catch(() => [])
        ]);
        categories = Object.fromEntries(data.categories.map(group => [group.id, group.emojis]));
        allEmojis = data.categories.flatMap(group => group.emojis);
        byValue = new Map(allEmojis.map(item => [item.value, item]));
        categories.Recent = recent();
        renderAllEmojis();
    }

    // Tạo nút react
    const btnReact = document.createElement('button');
    btnReact.className = 'btn-react';
    btnReact.type = 'button';
    btnReact.title = 'AllReacts';
    btnReact.setAttribute('aria-label', 'More reactions');
    btnReact.setAttribute('aria-expanded', 'false');
    const sheet = new Image();
    const preload = () => {
        if (!root.isConnected || pending) return;
        // Decode once while idle, without blocking the native Story controls.
        sheet.src = extension.runtime.getURL('data/facebook-32.png');
        sheet.decode().catch(() => console.warn('AllReacts emoji sheet unavailable'));
        pending = loadData().catch(error => {
            pending = null;
            console.error('AllReacts', error);
            surface.textContent = 'Cannot load emojis. Reopen to retry.';
        });
    };
    if (window.requestIdleCallback) requestIdleCallback(preload, { timeout: 800 });
    else setTimeout(preload, 100);
    watchUpdates(btnReact);

    const root = document.createElement('div');
    root.id = 'allreacts-picker';
    root.className = 'more-reactions';
    const emojiGroup = document.createElement('div');
    emojiGroup.className = 'emoji-group';
    const menuContainer = document.createElement('div');
    menuContainer.className = 'menu-container';
    root.append(btnReact, menuContainer);
    root.style.setProperty('--facebook-sheet', 'url("' + extension.runtime.getURL('data/facebook-32.png') + '")');

    let timeout, pinned = false, pausedPath, playbackButton;
    function open() {
        clearTimeout(timeout);
        if (!menuContainer.hidden) return;
        preload();
        if (data && recentChanged) {
            categories.Recent = recent();
            if (!searchBox.value) renderAllEmojis();
            recentChanged = false;
        }
        menuContainer.hidden = false;
        paintRows();
        btnReact.setAttribute('aria-expanded', 'true');
        const pause = document.querySelector('[role="button"][aria-label="Pause"], [role="button"][aria-label="Tạm dừng"]');
        if (pause?.getClientRects().length) {
            pausedPath = location.pathname;
            playbackButton = pause;
            pause.click();
        }
    }
    function close() {
        clearTimeout(timeout);
        pinned = false;
        if (menuContainer.hidden) return;
        menuContainer.hidden = true;
        btnReact.setAttribute('aria-expanded', 'false');
        if (pausedPath === location.pathname && root.isConnected) {
            if (playbackButton.isConnected && ['Play', 'Phát'].includes(playbackButton.ariaLabel)) {
                playbackButton.click();
            }
        }
        pausedPath = playbackButton = null;
    }
    menuContainer.hidden = true;
    root.addEventListener('mouseenter', open);
    root.addEventListener('mouseleave', () => {
        if (!pinned && !menuContainer.contains(document.activeElement)) timeout = setTimeout(close, 350);
    });
    btnReact.onclick = () => {
        if (pinned) return close();
        open();
        pinned = true;
        searchBox.focus();
    };
    document.addEventListener('pointerdown', e => {
        if (!menuContainer.hidden && !root.contains(e.target)) close();
    }, true);
    root.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Escape') {
            close();
            btnReact.focus();
        }
    });

    // Mapping category IDs and labels
    const categoryNames = ['Recent', 'people', 'nature', 'foods', 'activity', 'places', 'objects', 'symbols', 'flags'];
    const categoryLabels = ['Recent', 'Smileys & People', 'Animals & Nature', 'Food & Drink', 'Activity', 'Travel & Places', 'Objects', 'Symbols', 'Flags'];

    // SVG icons cho từng category
    const categoryIconsSVG = [
        '<svg class="lucide lucide-history" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /> <path d="M3 3v5h5" /> <path d="M12 7v5l4 2" /> </svg>',
        '<svg class="lucide lucide-smile" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <path d="M15 10V9" /> <path d="M16.472 15a6 6 0 0 1-8.943 0" /> <path d="M9 10V9" /> <circle cx="12" cy="12" r="10" /> </svg>',
        '<svg class="lucide lucide-paw-print" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <circle cx="11" cy="4" r="2" /> <circle cx="18" cy="8" r="2" /> <circle cx="20" cy="16" r="2" /> <path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045q-.64-2.065-2.7-2.705A3.5 3.5 0 0 1 5.5 10Z" /> </svg>',
        '<svg class="lucide lucide-apple" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <path d="M12 6.528V3a1 1 0 0 1 1-1" /> <path d="M18.237 21A15 15 0 0 0 22 11a6 6 0 0 0-10-4.472A6 6 0 0 0 2 11a15.1 15.1 0 0 0 3.763 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 21" /> </svg>',
        '<svg class="lucide lucide-volleyball" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <path d="M11 7a16 16 20 0 1 10.98 4.362" /> <path d="M12 12a13 13 0 0 1-8.66 5" /> <path d="M16.83 13.634a16 16 0 0 1-9.267 7.328" /> <path d="M20.66 17A13 13 0 0 0 12 12a13 13 0 0 1 0-10" /> <path d="M8.17 15.366a16 16 0 0 1-1.713-11.69" /> <circle cx="12" cy="12" r="10" /> </svg>',
        '<svg class="lucide lucide-car-front" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8" /> <path d="M7 14h.01" /> <path d="M17 14h.01" /> <rect width="18" height="8" x="3" y="10" rx="2" /> <path d="M5 18v2" /> <path d="M19 18v2" /> </svg>',
        '<svg class="lucide lucide-lightbulb" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" /> <path d="M9 18h6" /> <path d="M10 22h4" /> </svg>',
        '<svg class="lucide lucide-heart" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /> </svg>',
        '<svg class="lucide lucide-flag" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528" /> </svg>'
    ];
    // Tạo search container với icon
    const searchContainer = document.createElement('div');
    searchContainer.style.position = 'relative';
    searchContainer.style.width = '100%';

    const searchIcon = document.createElement('div');
    searchIcon.setAttribute('class', 'emoji-search-icon');
    searchIcon.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';

    const searchBox = document.createElement('input');
    searchBox.setAttribute('type', 'text');
    searchBox.setAttribute('class', 'emoji-search');
    searchBox.setAttribute('placeholder', 'Search emoji');

    searchContainer.appendChild(searchIcon);
    searchContainer.appendChild(searchBox);

    const categoryTabs = document.createElement('div');
    categoryTabs.className = 'emoji-category-tabs';
    searchBox.setAttribute('aria-label', 'Search emoji');
    const surface = document.createElement('div');
    surface.className = 'emoji-surface';
    emojiGroup.append(surface);

    // Keep a small buffer on both sides of the viewport, even during fast scrolls.
    const rowHeight = 40;
    const columns = 8;
    const rendered = new Map();
    let rows = [];
    let starts = [];
    let active = -1;
    let scrollFrame;
    function paintRows() {
        scrollFrame = null;
        if (menuContainer.hidden || !rows.length) return;
        const top = emojiGroup.scrollTop;
        const first = Math.max(0, Math.floor(top / rowHeight) - 3);
        const last = Math.min(rows.length, Math.ceil((top + emojiGroup.clientHeight) / rowHeight) + 3);
        for (const [index, node] of rendered) {
            if (index < first || index >= last) {
                node.remove();
                rendered.delete(index);
            }
        }
        for (let i = first; i < last; i++) {
            if (rendered.has(i)) continue;
            const row = document.createElement('div');
            row.style.top = i * rowHeight + 'px';
            if (typeof rows[i] === 'string') {
                row.className = 'emoji-category-header';
                row.textContent = rows[i];
            } else {
                row.className = 'emoji-row';
                for (const emoji of rows[i]) {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'emoji';
                    button.title = emoji.name;
                    button.setAttribute('aria-label', button.title);
                    button.dataset.value = emoji.value;
                    const [x, y] = positions[emoji.value];
                    button.style.backgroundPosition = -x + 'px ' + -y + 'px';
                    row.append(button);
                }
            }
            const next = rendered.get(i + 1);
            surface.insertBefore(row, next || null);
            rendered.set(i, row);
        }
        const index = starts.findLastIndex(start => start <= top + 2);
        if (index !== active) {
            categoryTabs.children[active]?.classList.remove('active');
            categoryTabs.children[index]?.classList.add('active');
            active = index;
        }
    }
    emojiGroup.addEventListener('scroll', () => {
        if (!scrollFrame) scrollFrame = requestAnimationFrame(paintRows);
    }, { passive: true });
    new ResizeObserver(paintRows).observe(emojiGroup);
    emojiGroup.addEventListener('click', event => {
        const button = event.target.closest('.emoji');
        if (!button) return;
        const emoji = byValue.get(button.dataset.value);
        if (!emoji) return;
        const icon = makeIcon(emoji.value, positions[emoji.value]);
        const origin = button.getBoundingClientRect();
        if (!reducedMotion.matches) {
            button.animate([{ transform: 'scale(1)' }, { transform: 'scale(.74)' },
                { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 240 });
        }
        sendEmoji(emoji, icon, origin);
        if (!reducedMotion.matches) {
            const exit = menuContainer.animate([
                { opacity: 1, transform: 'none' },
                { opacity: 0, transform: 'translateY(12px) scale(.93)' }
            ], { duration: 175, delay: 70, easing: 'ease-in', fill: 'forwards' });
            exit.onfinish = () => { close(); exit.cancel(); };
        } else close();
    });

    function renderAllEmojis() {
        const term = searchBox.value.toLowerCase().trim();
        rows = [];
        starts = [];
        function addSection(label, items) {
            rows.push(label);
            for (let i = 0; i < items.length; i += columns) {
                rows.push(items.slice(i, i + columns));
            }
        }
        if (term) {
            const matches = allEmojis.filter(item =>
                item.name.toLowerCase().includes(term) || item.value.includes(term));
            addSection(matches.length ? 'Search Results' : 'No results found', matches);
        } else {
            categoryNames.forEach((name, index) => {
                const items = categories[name] || [];
                starts.push(rows.length * rowHeight);
                if (items.length) addSection(categoryLabels[index], items);
            });
        }
        surface.replaceChildren();
        rendered.clear();
        surface.style.height = rows.length * rowHeight + 'px';
        emojiGroup.scrollTop = 0;
        paintRows();
    }
    searchBox.addEventListener('input', () => {
        if (data) renderAllEmojis();
    });
    categoryNames.forEach((name, index) => {
        const tab = document.createElement('button');
        tab.className = 'emoji-category-tab';
        tab.type = 'button';
        tab.dataset.category = name;
        tab.innerHTML = categoryIconsSVG[index];
        tab.title = categoryLabels[index];
        tab.setAttribute('aria-label', tab.title);
        tab.onclick = () => {
            if (!data) return;
            if (searchBox.value) {
                searchBox.value = '';
                renderAllEmojis();
            }
            emojiGroup.scrollTo({
                top: starts[index],
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
            });
        };
        categoryTabs.append(tab);
    });

    // Thêm các phần tử vào menu container theo thứ tự: search, emojiGroup, tabs
    menuContainer.appendChild(searchContainer);
    menuContainer.appendChild(emojiGroup);
    menuContainer.appendChild(categoryTabs);
    return { root, close };
}

// Only display confirmed replies for the current viewer. Never edit React's children.
const pendingIcons = [];
const clippedIcons = new Set();
let feedbackStory;
function restoreNativeIcons() {
    for (const node of clippedIcons) node.removeAttribute('data-allreacts-overflow');
    clippedIcons.clear();
}
const flights = new Set();
let strip;
let nativeGroup;
let nativeSnapshot = '';
let feedbackFrame;
const feedbackObserver = new MutationObserver(records => {
    if (strip?.isConnected && records.every(record => {
        if (record.target.closest?.('#allreacts-picker')) return true;
        if (nativeGroup) return nativeGroup.isConnected && !nativeGroup.parentElement.contains(record.target);
        return !Array.from(record.addedNodes).some(node => node.nodeType === 1 &&
            (node.matches('img[width="18"], .x14atkfc') || node.querySelector('img[width="18"]')));
    })) return;
    if (!feedbackFrame) feedbackFrame = requestAnimationFrame(() => {
        feedbackFrame = null;
        syncFeedback();
    });
});

function resetFeedback() {
    feedbackObserver.disconnect();
    strip?.remove();
    strip = nativeGroup = null;
    nativeSnapshot = '';
    pendingIcons.length = 0;
    feedbackStory = null;
    restoreNativeIcons();
    for (const flight of flights) flight.cancel();
    flights.clear();
}

function makeIcon(value, position) {
    const icon = document.createElement('span');
    icon.className = 'ar-reaction-icon';
    icon.role = 'img';
    icon.setAttribute('aria-label', value);
    icon.style.backgroundImage = picker.root.style.getPropertyValue('--facebook-sheet');
    icon.style.backgroundPosition = -position[0] + 'px ' + -position[1] + 'px';
    return icon;
}

function storyBounds() {
    const rail = anchor.getBoundingClientRect();
    // The reply bar is centered on the viewer even when the sidebar is open.
    const bar = slot?.hasAttribute('data-allreacts-slot') ? slot.parentElement : null;
    const rect = bar?.getBoundingClientRect();
    const center = rect ? rect.left + rect.width / 2 : rail.right - 168;
    const bottom = rail.top - 14;
    const height = Math.max(100, bottom - 12);
    const width = Math.min(innerWidth - 20, height * 9 / 16);
    const left = Math.min(innerWidth - width - 8, Math.max(8, center - width / 2));
    for (const el of document.elementsFromPoint(left + width / 2, height / 2)) {
        if (el.closest('#allreacts-picker')) continue;
        const box = el.getBoundingClientRect();
        if (box.height > height * .65 && Math.abs(box.width / box.height - 9 / 16) < .08) return box;
    }
    return { left, width, height, bottom };
}

function flyReaction(icon, origin) {
    if (!anchor?.isConnected) return;
    const box = storyBounds();
    const startX = Math.max(box.left + 25, Math.min(origin.left + origin.width / 2, box.left + box.width - 25));
    const startY = box.bottom + 20;
    const x = startX + (box.left + box.width * .58 - startX) * .35;
    const y = box.bottom - 56;
    const rise = Math.min(330, box.height * .48);
    const node = icon.cloneNode();
    node.classList.add('ar-flying');
    node.setAttribute('aria-hidden', 'true');
    document.body.append(node);
    const pose = (cx, cy, scale, angle) =>
        'translate3d(' + (cx - 16) + 'px,' + (cy - 16) + 'px,0) rotate(' + angle + 'deg) scale(' + scale + ')';
    const animation = node.animate([
        { transform: pose(startX, startY, .5, 0), opacity: 0, offset: 0 },
        { transform: pose(startX, startY - 26, 1.12, -5), opacity: 1, offset: .08 },
        { transform: pose(x, y, 1.52, 5), offset: .21 },
        { transform: pose(x - 13, y - rise * .34, 1.36, -4), offset: .45 },
        { transform: pose(x + 6, y - rise * .7, 1.48, 6), opacity: 1, offset: .73 },
        { transform: pose(x - 4, y - rise, .75, -3), opacity: 0 }
    ], { duration: 1150, delay: 95, easing: 'cubic-bezier(.22,.48,.4,1)', fill: 'both' });
    flights.add(animation);
    animation.onfinish = animation.oncancel = () => {
        node.remove();
        flights.delete(animation);
    };
    return animation;
}

// Read the visible viewer, never the Recent tab or another preloaded Story.
function readNativeRow() {
    const box = storyBounds();
    let bestDistance = Infinity;
    let group;
    for (const img of document.querySelectorAll('img[alt][width="18"][height="18"]')) {
        if (img.closest('[aria-hidden="true"], #allreacts-picker')) continue;
        let node = img.parentElement;
        for (let depth = 0; depth < 5 && node; depth++, node = node.parentElement) {
            let label = node.nextElementSibling;
            if (label && label === strip) label = label.nextElementSibling;
            if (!label || !/^(Đã gửi|Sent)(?:\s|$)/i.test(label.textContent.trim())) continue;
            const rect = label.getBoundingClientRect();
            if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight ||
                rect.right <= 0 || rect.left >= innerWidth || getComputedStyle(label).visibility === 'hidden') continue;
            const distance = Math.abs(rect.bottom - box.bottom) +
                Math.abs(rect.left - box.left - box.width / 2);
            if (distance < bestDistance && rect.bottom > box.bottom - 120 && rect.left < box.left + box.width &&
                rect.right > box.left) {
                bestDistance = distance;
                group = node;
            }
            break;
        }
    }
    const images = group ? [...group.querySelectorAll('img[alt][width="18"][height="18"]')] : [];
    return { group, images, snapshot: JSON.stringify(images.map(img => img.alt)) };
}

function syncFeedback(icon, before) {
    if ((!icon && !pendingIcons.length) || !anchor?.isConnected || location.pathname !== activePath) return;
    if (feedbackStory && feedbackStory !== getStoryId()) resetFeedback();
    if (!icon && !pendingIcons.length) return;
    const { group, images, snapshot } = readNativeRow();
    if (!icon && strip?.isConnected && group === nativeGroup && snapshot === nativeSnapshot && group) return;
    feedbackObserver.disconnect();
    restoreNativeIcons();
    // A fresh native row supersedes locally displayed reactions. A repeated
    // emoji counts as a new click unless Facebook already rendered this reply.
    if (group && snapshot !== nativeSnapshot) {
        if (nativeSnapshot && nativeSnapshot !== '[]') pendingIcons.length = 0;
        else if (pendingIcons.length) {
            const values = images.map(img => img.alt);
            for (let n = Math.min(values.length, pendingIcons.length); n > 0; n--) {
                if (values.slice(-n).every((v, i) => v === pendingIcons[i].ariaLabel)) {
                    pendingIcons.splice(0, n);
                    break;
                }
            }
        }
    }
    if (icon && !(group && before !== snapshot && images.at(-1)?.alt === icon.ariaLabel)) {
        feedbackStory = getStoryId();
        pendingIcons.push(icon);
        if (pendingIcons.length > 5) pendingIcons.shift();
    }
    nativeGroup = group;
    if (group) nativeSnapshot = snapshot;
    if (!pendingIcons.length) {
        strip?.remove();
        return;
    }
    strip ??= document.createElement('div');
    strip.setAttribute('role', 'status');
    strip.className = group ? 'ar-sent-inline' : 'ar-sent-overlay';
    strip.replaceChildren(...pendingIcons);
    if (group) {
        // Leave Facebook's images and recipient label in place. Only trim
        // the oldest cells while our confirmed additions occupy their space.
        for (const img of images.slice(0, Math.max(0, images.length + pendingIcons.length - 5))) {
            let cell = img;
            while (cell.parentElement !== group && cell.parentElement.querySelectorAll('img').length === 1) {
                cell = cell.parentElement;
            }
            cell.setAttribute('data-allreacts-overflow', '');
            clippedIcons.add(cell);
        }
        group.after(strip);
        strip.style.removeProperty('left');
        strip.style.removeProperty('top');
    } else {
        const box = storyBounds();
        strip.style.left = box.left + 14 + 'px';
        strip.style.top = box.bottom - 40 + 'px';
        strip.append(document.documentElement.lang.startsWith('vi') ? 'Đã gửi' : 'Sent');
        if (strip.parentElement !== document.body) document.body.append(strip);
    }
    if (icon?.isConnected && !reducedMotion.matches) {
        icon.animate([
            { transform: 'translateY(6px) scale(.35)', opacity: 0 },
            { transform: 'translateY(-3px) scale(1.25)', opacity: 1, offset: .6 },
            { transform: 'none', opacity: 1 }
        ], { duration: 330, easing: 'ease-out' });
    }
    feedbackObserver.observe(document.body, {
        subtree: true, childList: true, attributes: true, attributeFilter: ['alt', 'aria-hidden']
    });
}

async function sendEmoji(emoji, icon, origin) {
    const path = location.pathname;
    if (Date.now() - lastReactStoryAt < 250) return;
    lastReactStoryAt = Date.now();
    const storyId = getStoryId();
    const before = readNativeRow().snapshot;
    const flight = reducedMotion.matches ? null : flyReaction(icon, origin);
    try {
        await AllReactsAPI.send(storyId, emoji.value);
    } catch (error) {
        flight?.cancel();
        const messages = {
            LIMIT: 'Facebook is limiting reactions. Please wait before trying again.',
            SESSION: 'Cannot identify the Story or session. Refresh Facebook.',
            REJECTED: 'Facebook rejected the reaction.'
        };
        showError(messages[error.message] || 'Could not confirm delivery. Check the Story before retrying.');
        return;
    }
    if (path === location.pathname && storyId === getStoryId()) syncFeedback(icon, before);
    recentChanged = true;
    recentValues = [emoji.value, ...recentValues.filter(value => value !== emoji.value)].slice(0, 30);
    await extension.storage.local.set({ recentValues }).catch(() => {});
}

function showError(message) {
    document.querySelector('.allreacts-toast')?.remove();
    const toast = document.createElement('div');
    toast.className = 'allreacts-toast error';
    toast.setAttribute('role', 'alert');
    toast.textContent = message;
    document.body.append(toast);
    setTimeout(() => toast.remove(), 4000);
}
})();
