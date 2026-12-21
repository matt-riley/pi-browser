import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { Bridge } from '../src/bridge.ts';

for (const decision of ['deny', 'allow']) {
  test(`native first-time Chrome permission: ${decision}`, {
    skip: process.env.PI_BROWSER_NATIVE !== '1', timeout: 100_000,
  }, async (t) => {
    const temp = await mkdtemp(join(tmpdir(), 'pi-browser-native-'));
    const extension = resolve('chrome');
    const server = createServer((_req, res) => {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><title>Pi native smoke</title><p>Fixture page</p>');
    }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = `http://pi-browser-native.test:${server.address().port}`;
    const bridge = new Bridge({ persistent: true, statePath: join(temp, 'bridge.json'), port: 0 });
    let context;
    let other;
    t.after(async () => {
      await context?.close();
      await other?.stop();
      await bridge.stop();
      await new Promise((done) => server.close(done));
      await rm(temp, { recursive: true, force: true });
    });
    await bridge.start();
    context = await chromium.launchPersistentContext(join(temp, 'profile'), {
      channel: 'chromium', headless: false,
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`,
        '--host-resolver-rules=MAP pi-browser-native.test 127.0.0.1', '--no-proxy-server'],
    });
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    const base = `chrome-extension://${new URL(worker.url()).hostname}`;
    const existing = await context.newPage();
    await existing.goto(origin + '/existing');
    assert.equal(await existing.evaluate(() => isSecureContext), false);
    const popup = await context.newPage();
    await popup.goto(base + '/popup.html');
    await popup.locator('#port').fill(String(bridge.pairing.port));
    await popup.locator('#token').fill(bridge.pairing.token);
    await popup.getByRole('button', { name: 'Pair with Pi' }).click();
    await popup.getByText('Paired with Pi', { exact: false }).waitFor();
    assert.deepEqual(await bridge.request('tabs'), []);
    const settings = await context.newPage();
    await settings.goto(base + '/sites.html');
    await settings.locator('#open-url').fill(origin);
    assert.equal(await settings.evaluate(() => chrome.permissions.contains({ origins: ['http://pi-browser-native.test/*'] })), false);
    await settings.bringToFront();
    console.log(`In the disposable Chromium window, ${decision === 'deny' ? 'DENY' : 'ALLOW'} the native Pi Browser permission for pi-browser-native.test.`);
    await settings.getByRole('button', { name: 'Approve site' }).click();
    if (decision === 'deny') {
      await settings.getByText('Chrome site access was not approved.').waitFor({ timeout: 75_000 });
      assert.equal(await settings.evaluate(() => chrome.permissions.contains({ origins: ['http://pi-browser-native.test/*'] })), false);
      await assert.rejects(bridge.request('open', { url: origin + '/denied' }), /Approve/);
      assert.ok(context.pages().every((page) => page.url() !== origin + '/denied'));
    } else {
      await settings.getByText(origin, { exact: true }).waitFor({ timeout: 75_000 });
      assert.equal(await settings.evaluate(() => chrome.permissions.contains({ origins: ['http://pi-browser-native.test/*'] })), true);
      other = new Bridge({ persistent: true, statePath: join(temp, 'bridge.json'), port: bridge.pairing.port });
      await other.start();
      const tabs = await Promise.all(['one', 'two'].map((path) => bridge.request('open', { url: origin + '/' + path })));
      assert.ok(tabs.every((tab) => tab.status === 'opened'));
      assert.deepEqual((await bridge.request('tabs')).map(({ tabId }) => tabId).sort(),
        tabs.map(({ tabId }) => tabId).sort());
      assert.deepEqual(await other.request('tabs'), []);
      await assert.rejects(other.request('read', { tabId: tabs[0].tabId }), /not shared/);
      assert.match((await bridge.request('read', { tabId: tabs[0].tabId })).title, /Pi native smoke/);
      await settings.getByRole('button', { name: 'Clear site approvals' }).click();
      await settings.getByText('No approved sites.').waitFor();
      assert.equal(await settings.evaluate(() => chrome.permissions.contains({ origins: ['http://pi-browser-native.test/*'] })), false);
      assert.deepEqual(await bridge.request('tabs'), []);
    }
  });
}
