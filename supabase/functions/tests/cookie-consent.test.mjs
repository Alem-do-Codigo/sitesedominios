import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

import { generateHTML } from '../../../src/utils/htmlGenerator.js';

test('blocks optional trackers until category consent and revokes them without reload', () => {
  const html = generateHTML([], {}, {
    projectId: 'project-1',
    trackingEnabled: true,
    ga4MeasurementId: 'G-ABC1234567',
    metaPixelId: '123456789012345',
  });
  const script = scripts(html).find((code) => code.includes("blx_cookie_consent:"));
  assert.ok(script, 'cookie runtime must be present when a tracker is configured');

  const runtime = cookieRuntime(script);
  assert.deepEqual(runtime.urls, []);
  assert.deepEqual(JSON.parse(JSON.stringify(Array.from(runtime.context.window.dataLayer[0]))), ['consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  assert.equal(runtime.nodes['blx-cookie-banner'].style.display, 'block');

  runtime.nodes['blx-cookie-customize'].click();
  assert.equal(runtime.nodes['blx-cookie-preferences'].open, true);
  assert.equal(runtime.nodes['blx-cookie-necessary'].checked, true);
  assert.equal(runtime.nodes['blx-cookie-necessary'].disabled, true);
  runtime.nodes['blx-cookie-statistics'].checked = true;
  runtime.nodes['blx-cookie-marketing'].checked = true;
  runtime.nodes['blx-cookie-save'].click();

  assert.deepEqual(runtime.urls, [
    'https://www.googletagmanager.com/gtag/js?id=G-ABC1234567',
    'https://connect.facebook.net/en_US/fbevents.js',
  ]);
  assert.equal(runtime.context.window['ga-disable-G-ABC1234567'], false);
  assert.ok(runtime.context.window.dataLayer.some((entry) => entry[0] === 'config' && entry[1] === 'G-ABC1234567'));
  assert.ok(runtime.context.window.fbq.queue.some((entry) => entry[0] === 'track' && entry[1] === 'PageView'));

  runtime.nodes['blx-cookie-float'].click();
  runtime.nodes['blx-cookie-statistics'].checked = false;
  runtime.nodes['blx-cookie-marketing'].checked = false;
  runtime.nodes['blx-cookie-save'].click();
  assert.equal(runtime.context.window['ga-disable-G-ABC1234567'], true);
  assert.ok(runtime.context.window.fbq.queue.some((entry) => entry[0] === 'consent' && entry[1] === 'revoke'));

  runtime.nodes['blx-cookie-float'].click();
  runtime.nodes['blx-cookie-statistics'].checked = true;
  runtime.nodes['blx-cookie-marketing'].checked = true;
  runtime.nodes['blx-cookie-save'].click();
  assert.equal(runtime.urls.length, 2, 'provider scripts load only once per page');
  assert.equal(runtime.context.window.fbq.queue.filter((entry) => entry[0] === 'track' && entry[1] === 'PageView').length, 1);
  assert.equal(runtime.context.window.dataLayer.filter((entry) => entry[0] === 'config').length, 1);
});

test('reject optional action persists a project-scoped, expiring decision', () => {
  const html = generateHTML([], {}, {
    projectId: 'project-2',
    trackingEnabled: true,
    ga4MeasurementId: 'G-ABC1234567',
  });
  const runtime = cookieRuntime(scripts(html).find((code) => code.includes("blx_cookie_consent:")));
  runtime.nodes['blx-cookie-reject'].click();

  const saved = JSON.parse(runtime.storage.get('blx_cookie_consent:project-2'));
  assert.equal(saved.statistics, false);
  assert.equal(saved.marketing, false);
  assert.equal(saved.version, 1);
  assert.ok(saved.expiresAt > Date.now() + 179 * 86400000);
  assert.equal(runtime.nodes['blx-cookie-float'].style.display, 'flex');
});

test('uses the latest preference when provider scripts finish loading', () => {
  const html = generateHTML([], {}, {
    projectId: 'project-slow', trackingEnabled: true,
    ga4MeasurementId: 'G-ABC1234567', metaPixelId: '123456789012345',
  });
  const runtime = cookieRuntime(scripts(html).find((code) => code.includes("blx_cookie_consent:")), false);

  runtime.nodes['blx-cookie-accept'].click();
  assert.equal(runtime.pending.length, 2);
  runtime.nodes['blx-cookie-float'].click();
  runtime.nodes['blx-cookie-statistics'].checked = false;
  runtime.nodes['blx-cookie-marketing'].checked = false;
  runtime.nodes['blx-cookie-save'].click();
  runtime.nodes['blx-cookie-float'].click();
  runtime.nodes['blx-cookie-statistics'].checked = true;
  runtime.nodes['blx-cookie-marketing'].checked = true;
  runtime.nodes['blx-cookie-save'].click();
  runtime.pending.forEach((element) => element.onload());

  assert.equal(runtime.context.window.dataLayer.filter((entry) => entry[0] === 'config').length, 1);
  assert.equal(runtime.context.window.fbq.queue.filter((entry) => entry[0] === 'track' && entry[1] === 'PageView').length, 1);
});

function scripts(html) {
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
}

function cookieRuntime(script, autoLoad = true) {
  const listeners = {};
  const node = (id, extra = {}) => ({
    id, style: {}, checked: false, disabled: false, open: false,
    addEventListener(name, callback) { (listeners[id] ||= {})[name] = callback; },
    click() { listeners[id]?.click?.({ preventDefault() {} }); },
    focus() {},
    getBoundingClientRect() { return { height: 180 }; },
    showModal() { this.open = true; },
    close() { this.open = false; },
    ...extra,
  });
  const ids = ['blx-cookie-banner', 'blx-cookie-float', 'blx-cookie-accept', 'blx-cookie-reject', 'blx-cookie-customize', 'blx-cookie-preferences', 'blx-cookie-necessary', 'blx-cookie-statistics', 'blx-cookie-marketing', 'blx-cookie-save', 'blx-cookie-cancel'];
  const nodes = Object.fromEntries(ids.map((id) => [id, node(id)]));
  nodes['blx-cookie-necessary'].checked = true;
  nodes['blx-cookie-necessary'].disabled = true;
  const storage = new Map();
  const urls = [];
  const pending = [];
  const append = (element) => { urls.push(element.src); pending.push(element); if (autoLoad) element.onload?.(); };
  const document = {
    cookie: '_ga=one; _ga_ABC=two; _fbp=three; _fbc=four',
    getElementById: (id) => nodes[id] || null,
    querySelectorAll: () => [],
    createElement: () => ({}),
    head: { appendChild: append },
    documentElement: { style: { setProperty() {} }, appendChild: append },
  };
  const window = { location: { hostname: 'www.example.pt', pathname: '/artigos/demo' }, addEventListener() {} };
  const context = {
    window, document,
    localStorage: { getItem: (key) => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) },
    Date, JSON, Math, setTimeout: (callback) => callback(), clearTimeout() {}, console,
  };
  vm.runInNewContext(script, context);
  return { context, nodes, storage, urls, pending };
}
