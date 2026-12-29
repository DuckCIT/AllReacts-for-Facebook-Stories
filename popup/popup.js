const toggle = document.getElementById('toggle-switch');
const version = chrome.runtime.getManifest().version;
document.getElementById('version').textContent = 'v' + version;
document.querySelector('.close-btn').onclick = () => window.close();

chrome.storage.sync.get('toggleState', data => {
    toggle.checked = data.toggleState === true;
    toggle.disabled = false;
});
toggle.onchange = async () => {
    toggle.disabled = true;
    try {
        await chrome.storage.sync.set({ toggleState: toggle.checked });
    } catch {
        toggle.checked = !toggle.checked;
        document.querySelector('label small').textContent = 'Could not save. Try again.';
    } finally {
        toggle.disabled = false;
    }
};

const updates = document.getElementById('update-button');
const panel = document.getElementById('release');
const statusText = document.getElementById('status');
const download = document.getElementById('download');
const retry = document.getElementById('retry');

function expand(visible) {
    panel.hidden = !visible;
    updates.setAttribute('aria-expanded', String(visible));
}

async function check(force = false) {
    retry.disabled = true;
    statusText.textContent = 'Checking for updates…';
    let result;
    try {
        result = await chrome.runtime.sendMessage({ action: 'checkUpdate', force });
    } catch {
        result = { offline: true };
    }
    const { latest, available, offline, url } = result;
    updates.classList.toggle('available', !!available);
    download.hidden = !available;
    if (available) {
        download.href = url;
        statusText.textContent = 'AllReacts v' + latest + ' available' + (offline ? ' (cached)' : '');
        expand(true);
    } else {
        statusText.textContent = offline ? 'Update check failed. Try again.' : 'Up to date · v' + version;
    }
    updates.title = statusText.textContent;
    retry.disabled = false;
}

updates.onclick = () => expand(panel.hidden);
retry.onclick = () => check(true);
check();
