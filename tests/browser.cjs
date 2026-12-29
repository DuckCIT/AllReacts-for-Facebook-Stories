const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');

async function main() {
    const root = path.resolve(process.argv[2] || '.');
    const context = await chromium.launchPersistentContext('', {
        channel: 'chromium', headless: true, executablePath: process.env.CHROMIUM_PATH,
        args: ['--disable-extensions-except=' + root, '--load-extension=' + root],
        viewport: { width: 950, height: 690 }
    });
    try {
        const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
        const id = new URL(worker.url()).host;
        const page = await context.newPage();
        async function preview(selector, filename) {
            if (!process.env.PREVIEWS) return;
            await page.waitForTimeout(500);
            await page.locator(selector).screenshot({ path: path.join(process.env.PREVIEWS, filename) });
        }
        page.setDefaultTimeout(5000);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        let fail = false;
        await page.route('https://www.facebook.com/**', route => {
            if (route.request().url().endsWith('/api/graphql/')) {
                return route.fulfill({ json: fail ? { errors: [{}] } : { data: { reply: { id: 'mock' } } } });
            }
            return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<html lang="vi"><style>body{background:#111}main{position:fixed;right:12px;bottom:10px;display:flex;flex-wrap:wrap;width:690px;align-items:center}main>div:first-child{width:354px;height:40px}main>div:last-child{width:336px}[role=toolbar]{display:flex;gap:6px}article{position:fixed;bottom:76px;left:425px;width:337px;height:600px;background:#125ab4}footer{position:absolute;bottom:15px;left:14px;color:white;display:flex}footer>div{display:flex}</style><main></main><article><footer><div></div><div>Đã gửi cho Test</div></footer></article></html>' });
        });
        await page.goto('https://www.facebook.com/');
        await page.evaluate(() => {
            document.cookie = 'c_user=123';
            localStorage.setItem('emojiHistory', JSON.stringify([{ value: '😏' }]));
            const fixture = document.createElement('script');
            fixture.type = 'application/json';
            fixture.textContent = '["DTSGInitialData",[],{"token":"test"}]';
            document.body.append(fixture);
            history.pushState({}, '', '/stories/123/' + btoa('S:_ISC:123') + '/');
            const buttons = '<div role="button" aria-label="Test"><div><canvas width="39" height="39"></canvas></div></div>';
            document.querySelector('main').innerHTML = '<div role="textbox"></div><div><div role="dialog" aria-label="Reactions"><div role="toolbar">' + buttons.repeat(7) + '</div></div></div>';
        });
        const btn = page.locator('.btn-react');
        await btn.waitFor();
        await page.waitForTimeout(750);
        const input = await page.locator('[role=textbox]').boundingBox();
        const last = await page.locator('canvas').last().boundingBox();
        const plus = await btn.boundingBox();
        assert(Math.abs(input.y - last.y) < 2 && Math.abs(plus.y - last.y) < 2);
        assert(Math.abs(plus.x - last.x - last.width - 7) < 1);
        const row = values => page.evaluate(values => {
            document.querySelector('footer>div').innerHTML = values.map(v =>
                '<div><span><img alt="' + v + '" width="18" height="18"></span></div>').join('');
        }, values);
        const visible = () => page.evaluate(() => [...document.querySelectorAll('footer img, footer .ar-reaction-icon')]
            .filter(el => el.getClientRects().length).map(el => el.alt || el.ariaLabel));
        const send = async () => {
            await btn.click();
            await page.locator('.emoji[data-value="😀"]').first().click();
            await page.waitForTimeout(450);
        };
        await btn.click();
        await page.locator('.emoji[data-value="😀"]').waitFor();
        if (process.env.PREVIEWS) {
            await page.locator('[data-category="people"]').click();
            await page.waitForTimeout(450);
            await preview('.menu-container', 'shot-1.png');
        }
        await page.keyboard.press('Escape');
        await row(['😏', '😏', '😛', '😛', '😙']);
        await send();
        assert.deepEqual(await visible(), ['😏', '😛', '😛', '😙', '😀']);
        await send();
        const expected = ['😛', '😛', '😙', '😀', '😀'];
        assert.deepEqual(await visible(), expected);
        await row(expected);
        await page.waitForTimeout(200);
        assert.deepEqual(await visible(), expected);
        fail = true;
        await send();
        await page.locator('.allreacts-toast.error').waitFor();
        assert.deepEqual(await visible(), expected);
        await btn.click();
        await page.locator('.emoji-search').fill('grinning face');
        await page.getByText('Search Results').waitFor();
        await page.locator('[data-category="nature"]').click();
        await page.waitForTimeout(900);
        assert(await page.locator('.emoji').count() <= 128);
        await page.keyboard.press('Escape');
        await page.evaluate(() => history.pushState({}, '', '/'));
        await btn.waitFor({ state: 'detached' });
        await page.goto('chrome-extension://' + id + '/popup/popup.html');
        await preview('body', 'shot-2.png');
        await page.locator('input').click();
        await page.reload();
        await page.locator('input:checked').waitFor();
        await page.locator('#update-button').click();
        await page.locator('#status').waitFor();
        assert(await page.evaluate(() => document.body.scrollWidth <= 344));
        const state = await worker.evaluate(async () => ({
            saved: await chrome.storage.local.get(['recentValues', 'release']),
            alarm: await chrome.alarms.get('allreacts-updates')
        }));
        assert.deepEqual(state.saved.recentValues, ['😀', '😏']);
        assert.equal(state.alarm.periodInMinutes, 360);
        assert.deepEqual(errors, []);
        // Emulate a previously notified release in this temporary profile only.
        await worker.evaluate(() => chrome.storage.local.set({
            release: { latest: '2.10.0', checked: Date.now(), available: true },
            notifiedVersion: '2.10.0'
        }));
        await page.reload();
        await page.locator('#download').waitFor();
        assert.equal(await page.locator('#download').getAttribute('href'),
            'https://github.com/DuckCIT/AllReacts-for-Facebook-Stories/releases/tag/v2.10.0');
        assert.equal(await worker.evaluate(() => chrome.action.getBadgeText({})), 'NEW');
        await page.locator('#retry').click();
        await page.locator('#retry:enabled').waitFor({ timeout: 15000 });
        if (state.saved.release?.latest === '2.0.1' && !(await worker.evaluate(async () =>
            (await chrome.storage.local.get('release')).release.offline))) {
            assert.equal(await worker.evaluate(() => chrome.action.getBadgeText({})), '');
        }
        console.log('Browser checks passed', state.saved.release);
    } finally {
        await context.close();
    }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
