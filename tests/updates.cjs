const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function worker(version = '2.1.0', store = {}) {
    const events = {};
    const on = key => ({ addListener: fn => { events[key] = fn; } });
    const calls = { requests: 0, notices: [], tabs: [], badge: '', remote: version };
    const chrome = {
        runtime: {
            getManifest: () => ({ version }),
            onStartup: on('start'), onInstalled: on('install'), onMessage: on('message')
        },
        storage: { local: {
            get: async () => store, set: async data => Object.assign(store, data)
        } },
        alarms: { get: async () => calls.alarm, create: (id, options) => { calls.alarm = options; }, onAlarm: on('alarm') },
        action: { setBadgeText: ({ text }) => { calls.badge = text; }, setBadgeBackgroundColor() {} },
        notifications: {
            create: (id, options) => {
                if (calls.blocked) throw new Error('blocked');
                calls.notices.push(options.title);
            },
            clear() {}, onClicked: on('click')
        },
        tabs: { create: tab => calls.tabs.push(tab.url) }
    };
    const fetch = async () => {
        calls.requests++;
        if (!calls.remote) throw new Error('offline');
        return { ok: true, json: async () => ({ version: calls.remote, changelog: 'https://example.org/' }) };
    };
    const ctx = vm.createContext({ chrome, fetch, AbortSignal });
    vm.runInContext(fs.readFileSync('background.js', 'utf8'), ctx);
    return { ctx, calls, events, store };
}

test('compare numeric components and reject malformed versions', () => {
    const { ctx } = worker();
    assert(ctx.newer('2.10.0', '2.9.9'));
    assert(ctx.newer('2.1.0.1', '2.1.0'));
    assert(!ctx.newer('2.1.0.0', '2.1.0'));
    for (const bad of [null, '2.1', '2.0.1-beta', '3.2.65536', '03.1.0', '1.0.0/../']) {
        assert(!ctx.validVersion(bad));
    }
});

test('one notice per release, cache, worker restart, upgrade and trusted links', async () => {
    const { ctx, calls, events, store } = worker('2.1.0', { update_notified: true });
    calls.remote = '2.2.0';
    await Promise.all([events.install(), events.start(), ctx.check(true)]);
    assert.equal(calls.requests, 1);
    assert.equal(calls.alarm.periodInMinutes, 360);
    await ctx.check();
    assert.equal(calls.requests, 1);
    await ctx.check(true);
    assert.equal(calls.notices.length, 1);
    assert.equal(calls.badge, 'NEW');
    calls.remote = '2.3.0';
    await ctx.check(true);
    assert.equal(calls.notices.length, 2);
    const restart = worker('2.1.0', store);
    await restart.events.click('allreacts-release');
    assert.equal(restart.calls.tabs[0], 'https://github.com/DuckCIT/AllReacts-for-Facebook-Stories/releases/tag/v2.3.0');
    const upgrade = worker('2.3.0', store);
    await upgrade.events.install();
    assert.equal(upgrade.calls.badge, '');
    assert.equal(upgrade.calls.notices.length, 0);
});

test('retry blocked notification and retain the badge on offline or bad feeds', async () => {
    const { ctx, calls, store } = worker();
    calls.remote = '2.2.0';
    calls.blocked = true;
    await ctx.check(true);
    assert(!store.notifiedVersion);
    calls.blocked = false;
    for (const invalid of [null, 'bad']) {
        calls.remote = invalid;
        const state = await ctx.check(true);
        assert(state.offline && state.available);
        assert.equal(calls.badge, 'NEW');
    }
    assert.equal(calls.notices.length, 1);
    calls.remote = '2.0.1';
    await ctx.check(true);
    assert.equal(calls.badge, '');
});
