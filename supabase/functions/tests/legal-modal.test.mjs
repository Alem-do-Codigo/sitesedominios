import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import sanitizeHtml from 'sanitize-html';
import { generateHTML } from '../../../src/utils/htmlGenerator.js';
import { sanitizeLegalSettings } from '../../../src/utils/legalSanitizer.js';

test('legal buttons can open and close a dialog even when documents are not configured', () => {
  const html = generateHTML([], {}, {});
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]).find(code => code.includes('window.blxOpenLegal ='));
  assert.ok(script, 'legal handler must exist even without configured content');
  assert.match(html, /<dialog id="blx-legal-modal"[^>]*aria-labelledby="blx-legal-title"/);
  assert.match(html, /id="blx-legal-close"[^>]*aria-label="Fechar"/);
  assert.match(html, /window\.blxLegalDocs/);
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
  assert.match(html, /Política da demonstração\./);
});

test('embeds legal documents as inert data instead of parsed hidden markup', () => {
  const html = generateHTML([], {}, { privacyPolicyContent: '<p>Política segura</p>' });
  assert.doesNotMatch(html, /data-legal-source=/);
  assert.match(html, /window\.blxLegalDocs/);
});

test('server sanitizer keeps text formatting and safe links while removing active content', () => {
  const settings = sanitizeLegalSettings({
    privacyPolicyContent: '<p style="text-align:center;background:url(javascript:alert(1))"><strong>Texto</strong> <a href="https://example.pt" onclick="alert(1)">site</a><script>alert(1)</script><iframe src="https://evil.test"></iframe></p>',
    cookiePolicyContent: '<a href="javascript:alert(1)">mau</a><a href="/cookies">interno</a>',
  }, sanitizeHtml);

  assert.match(settings.privacyPolicyContent, /<strong>Texto<\/strong>/);
  assert.match(settings.privacyPolicyContent, /href="https:\/\/example\.pt"/);
  assert.match(settings.privacyPolicyContent, /text-align:center/);
  assert.doesNotMatch(settings.privacyPolicyContent, /script|iframe|onclick|url\(/i);
  assert.doesNotMatch(settings.cookiePolicyContent, /javascript:/i);
  assert.match(settings.cookiePolicyContent, /href="\/cookies"/);
});
