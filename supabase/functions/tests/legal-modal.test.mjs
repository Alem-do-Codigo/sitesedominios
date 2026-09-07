import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { generateHTML } from '../../../src/utils/htmlGenerator.js';

test('legal buttons can open and close a dialog even when documents are not configured', () => {
  const html = generateHTML([], {}, {});
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]).find(code => code.includes('window.blxOpenLegal ='));
  assert.ok(script, 'legal handler must exist even without configured content');
  assert.match(html, /<dialog id="blx-legal-modal"[^>]*aria-labelledby="blx-legal-title"/);
  assert.match(html, /id="blx-legal-close"[^>]*aria-label="Fechar"/);
  assert.match(html, /data-legal-source="privacy"[^>]*><p>Conteúdo não configurado\.<\/p>/);
  const events = {};
  const modal = {
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    addEventListener(name, callback) { events[name] = callback; },
  };
  const title = {};
  const body = {};
  const closeButton = { addEventListener(name, callback) { events.close = callback; } };
  const nodes = { 'blx-legal-modal': modal, 'blx-legal-title': title, 'blx-legal-body': body, 'blx-legal-close': closeButton };
  const window = {};
  vm.runInNewContext(script, { window, document: {
    getElementById: id => nodes[id],
    querySelector: () => ({ getAttribute: () => 'Termos de Uso', innerHTML: '<p>Conteúdo não configurado.</p>' }),
  } });
  window.blxOpenLegal('terms');
  assert.equal(modal.open, true);
  assert.equal(title.textContent, 'Termos de Uso');
  assert.equal(body.innerHTML, '<p>Conteúdo não configurado.</p>');
  events.close();
  assert.equal(modal.open, false);
  window.blxOpenLegal('privacy');
  events.click({ target: modal });
  assert.equal(modal.open, false);
});

test('legal dialog keeps the configured document content', () => {
  const html = generateHTML([], {}, { privacyPolicyContent: '<p>Política da demonstração.</p>' });
  assert.match(html, /data-legal-source="privacy"[^>]*><p>Política da demonstração\.<\/p>/);
});
