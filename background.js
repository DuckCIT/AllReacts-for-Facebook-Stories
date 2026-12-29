'use strict';

const repo = 'DuckCIT/AllReacts-for-Facebook-Stories';
const feed = 'https://raw.githubusercontent.com/' + repo + '/main/data/version.json';
const alarm = 'allreacts-updates';
const notification = 'allreacts-release';
const installed = chrome.runtime.getManifest().version;
const sixHours = 360;
let checking;

function validVersion(value) {
    return typeof value === 'string' && /^\d{1,5}(?:\.\d{1,5}){2,3}$/.test(value)
        && value.split('.').every(n => Number(n) <= 65535 && String(Number(n)) === n);
}

function newer(a, b) {
    const left = a.split('.').map(Number);
    const right = b.split('.').map(Number);
    for (let i = 0; i < 4; i++) {
        const difference = (left[i] || 0) - (right[i] || 0);
        if (difference) return difference > 0;
    }
    return false;
}

function releaseUrl(version) {
    return 'https://github.com/' + repo + '/releases/tag/v' + version;
}

async function refresh(force) {
    const { release = {}, notifiedVersion } = await chrome.storage.local.get(['release', 'notifiedVersion']);
    let latest = release.latest;
    let checked = release.checked || 0;
    let offline = false;
    if (force || !checked || Date.now() - checked >= 60 * 60 * 1000) {
        try {
            const response = await fetch(feed, {
                cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000)
            });
            if (!response.ok) throw new Error('Update feed unavailable');
            const { version } = await response.json();
            if (!validVersion(version)) throw new Error('Invalid version');
            latest = version;
            checked = Date.now();
        } catch {
            // A temporary outage must not clear the last known update.
            offline = true;
        }
    }
    const available = validVersion(latest) && newer(latest, installed);
    const state = { latest, checked, available, offline };
    await chrome.storage.local.set({ release: state });
    await chrome.action.setBadgeBackgroundColor({ color: '#7052df' });
    await chrome.action.setBadgeText({ text: available ? 'NEW' : '' });
    if (!available) {
        await chrome.notifications.clear(notification);
    } else if (notifiedVersion !== latest) {
        try {
            await chrome.notifications.create(notification, {
                type: 'basic', iconUrl: 'icons/icon128.png',
                title: 'AllReacts v' + latest + ' is available',
                message: 'Open the release for the ZIP and upgrade instructions.'
            });
            await chrome.storage.local.set({ notifiedVersion: latest });
        } catch {
            // Toolbar and popup stay usable when desktop notifications fail.
        }
    }
    return state;
}

function check(force = false) {
    if (!checking) checking = refresh(force).finally(() => { checking = null; });
    return checking;
}

async function initialize() {
    if (!await chrome.alarms.get(alarm)) {
        await chrome.alarms.create(alarm, { periodInMinutes: sixHours });
    }
    await check(true);
}

chrome.runtime.onInstalled.addListener(initialize);
chrome.runtime.onStartup.addListener(initialize);
chrome.alarms.onAlarm.addListener(event => {
    if (event.name === alarm) check(true);
});
chrome.notifications.onClicked.addListener(async id => {
    if (id !== notification) return;
    const { release } = await chrome.storage.local.get('release');
    if (release?.available && validVersion(release.latest)) {
        await chrome.tabs.create({ url: releaseUrl(release.latest) });
    }
    await chrome.notifications.clear(id);
});
chrome.runtime.onMessage.addListener((request, sender, respond) => {
    if (request?.action !== 'checkUpdate') return;
    check(request.force === true).then(state => {
        respond({ ...state, url: state.available ? releaseUrl(state.latest) : null });
    }, () => respond({ offline: true }));
    return true;
});
