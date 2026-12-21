import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

// Load the extension worker against a minimal fake of the Chrome APIs it touches at startup.
async function startWorker({ stored, origins, exercise, onWake, contains = async () => false, connect }) {
  const calls = [];
  const event = { addListener() {} };
  let onMessage;
  let onRemoved;
  const nativeSocket = globalThis.WebSocket;
  if (connect) globalThis.WebSocket = class {
    constructor() { connect(this); }
    close() { this.onclose?.(); }
  };
  globalThis.chrome = {
    storage: {
      session: { get: async () => ({}), set: async () => {}, clear: async () => {} },
      local: { get: async () => ({ ...stored }), set: async (value) => { calls.push(['storage.set', value]); },
        remove: async (key) => { calls.push(['storage.remove', key]); } },
    },
    permissions: {
      onRemoved: { addListener: (handler) => { onRemoved = handler; } },
      contains,
      getAll: async () => ({ origins: [...origins], permissions: ['activeTab', 'alarms', 'scripting', 'storage', 'tabs'] }),
      remove: async (request) => { calls.push(['permissions.remove', request]); return true; },
    },
    action: { setBadgeBackgroundColor: async () => {}, setBadgeText: async () => {} },
    alarms: { get: async () => undefined, create: async () => {}, clear: async () => true, onAlarm: event },
    runtime: { id: 'fixture', getManifest: () => ({}), getURL: (path) => path, onStartup: event,
      onMessage: { addListener: (handler) => { onMessage = handler; } }, onSuspend: event },
    tabs: { onRemoved: event, onUpdated: event },
  };
  await import(`../chrome/background.js?worker=${Math.random()}`);
  const send = (message, page = 'sites.html') =>
    new Promise((resolve) => onMessage(message, { id: 'fixture', url: page }, resolve));
  const revoke = (patterns) => onRemoved({ origins: patterns });
  try {
    onWake?.(revoke);
    await send({ type: 'status' });
    if (exercise) await exercise(send, calls, revoke);
    await delay(20);
  } finally {
    if (connect) await send({ type: 'stop' }, 'popup.html');
    globalThis.WebSocket = nativeSocket;
    delete globalThis.chrome;
  }
  return calls;
}

test('on load, a stored allowed-sites list and the site permissions it granted are removed', async () => {
  const calls = await startWorker({
    stored: { policies: [{ origin: 'https://github.com', actions: ['click', 'navigate', 'read'] }] },
    origins: ['https://github.com/*'],
  });
  assert.deepEqual(calls, [
    ['storage.remove', 'policies'],
    ['permissions.remove', { origins: ['https://github.com/*'] }],
  ]);
});

test('with nothing left over, load removes no site permissions', async () => {
  const calls = await startWorker({ stored: {}, origins: [] });
  assert.deepEqual(calls, [['storage.remove', 'policies']]);
});

test('on load, only current explicit open-site permissions are kept', async () => {
  const calls = await startWorker({
    stored: { openSites: ['https://example.com', 'https://invalid.example/path', 'https://*.example.net'] },
    origins: ['https://example.com/*', 'https://invalid.example/*', 'https://*.example.net/*'],
  });
  assert.deepEqual(calls, [
    ['storage.remove', 'policies'],
    ['storage.set', { openSites: ['https://example.com'] }],
    ['permissions.remove', { origins: ['https://invalid.example/*', 'https://*.example.net/*'] }],
  ]);
});

test('clear site approvals removes Chrome permission and forgets the exact origin', async () => {
  const pattern = 'https://example.com/*';
  const calls = await startWorker({
    stored: { openSites: ['https://example.com:8443'] },
    origins: [pattern],
    exercise: async (popup) => {
      assert.deepEqual((await popup({ type: 'status' })).result.openSites, ['https://example.com:8443']);
      assert.deepEqual((await popup({ type: 'clear_open_sites' })).result.openSites, []);
    },
  });
  assert.deepEqual(calls, [
    ['storage.remove', 'policies'],
    ['storage.set', { openSites: [] }],
    ['permissions.remove', { origins: [pattern] }],
  ]);
});

test('a permission removal waking the worker prunes saved approvals, including every port', async () => {
  const pattern = 'https://example.com/*';
  const keep = 'https://another.example';
  const calls = await startWorker({
    stored: { openSites: ['https://example.com', 'https://example.com:8443', keep] },
    origins: [pattern, keep + '/*'],
    onWake: (revoke) => revoke([pattern]),
    exercise: async (popup) => {
      assert.deepEqual((await popup({ type: 'status' })).result.openSites, [keep]);
    },
  });
  assert.deepEqual(calls, [
    ['storage.remove', 'policies'],
    ['storage.set', { openSites: [keep] }],
  ]);
});

test('startup persists the pruned list even if no removal event arrives', async () => {
  const calls = await startWorker({ stored: { openSites: ['https://example.com'] }, origins: [] });
  assert.deepEqual(calls, [['storage.remove', 'policies'], ['storage.set', { openSites: [] }]]);
});

test('a reconnect failure neither interrupts an in-flight site approval nor cancels a queued clear', { timeout: 3000 }, async () => {
  const pattern = 'https://example.com/*';
  const base = 'https://example.com';
  const origin = base + ':8443';
  const socket = Promise.withResolvers();
  const checking = Promise.withResolvers();
  const permission = Promise.withResolvers();
  const calls = await startWorker({
    stored: { pairing: { port: 43210, token: 'a'.repeat(64) }, openSites: [base] },
    origins: [pattern],
    connect: socket.resolve,
    contains() { checking.resolve(); return permission.promise; },
    exercise: async (settings) => {
      const reconnect = await socket.promise;
      const approve = settings({ type: 'allow_open_site', origin });
      await checking.promise;
      const clear = settings({ type: 'clear_open_sites' });
      reconnect.close();
      permission.resolve(true);
      const approved = await approve;
      const cleared = await clear;
      assert.equal(approved.error, undefined);
      assert.equal(cleared.error, undefined);
      assert.deepEqual(approved.result.openSites, [base, origin]);
      assert.deepEqual(cleared.result.openSites, []);
    },
  });
  assert.deepEqual(calls.filter(([op]) => op === 'storage.set' || op === 'permissions.remove'), [
    ['storage.set', { openSites: [base, origin] }],
    ['storage.set', { openSites: [] }],
    ['permissions.remove', { origins: [pattern] }],
  ]);
});
