const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const handlebars = require('handlebars');

test('mobile navigation renders every destination and marks the current page', () => {
  const template = handlebars.compile(fs.readFileSync('views/partials/_navbar.handlebars', 'utf8'));
  handlebars.registerHelper('eq', (a, b) => a === b);
  for (const page of ['home', 'about', 'book', 'work', 'photography', 'contact']) {
    const html = template({ page });
    assert.equal((html.match(/id="menu"/g) || []).length, 1);
    assert.ok(html.includes('aria-controls="menu" aria-expanded="false" aria-haspopup="dialog"'));
    const dialog = html.slice(html.indexOf('<dialog'));
    for (const path of ['/', '/about', '/book', '/work', '/photography', '/contact']) {
      assert.ok(dialog.includes(`href="${path}"`), `${page}: ${path}`);
    }
    assert.equal((dialog.match(/aria-current="page"/g) || []).length, 1);
    assert.ok(dialog.includes('aria-label="Close menu"'));
  }
});

test('real dialog handlers open, close, reopen and allow mobile links to navigate', () => {
  class Node {
    constructor() { this.handlers = {}; this.attributes = {}; }
    addEventListener(name, handler) { (this.handlers[name] ||= []).push(handler); }
    setAttribute(name, value) { this.attributes[name] = value; }
    emit(name, event = {}) { (this.handlers[name] || []).forEach(handler => handler(event)); }
  }
  const trigger = new Node();
  trigger.dataset = { dialogOpen: 'menu' };
  const closeButton = new Node();
  const links = Array.from({ length: 6 }, () => new Node());
  let observer;
  class Dialog extends Node {
    constructor() { super(); this.id = 'menu'; this.open = false; }
    showModal() { this.open = true; observer(); }
    close() { this.open = false; this.emit('close'); }
    querySelectorAll(selector) { return selector === 'a' ? links : selector === '[data-dialog-close]' ? [closeButton] : []; }
  }
  const menu = new Dialog();
  const recorded = [];
  const document = {
    body: { style: { overflow: '' } },
    getElementById: id => id === 'menu' ? menu : null,
    querySelector: selector => selector === '#menu' ? menu : selector === 'dialog[open]' && menu.open ? menu : null,
    querySelectorAll: selector => selector === '[data-dialog-open]' ? [trigger] : selector === 'dialog' ? [menu] : [],
    dispatchEvent: event => recorded.push(event),
  };
  const context = {
    document, HTMLDialogElement: Dialog,
    MutationObserver: class { constructor(callback) { observer = callback; } observe() {} },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    $: (selector, root = document) => root.querySelector(selector),
    $$: (selector, root = document) => Array.from(root.querySelectorAll(selector)),
  };
  const script = fs.readFileSync('public/js/script.js', 'utf8');
  vm.runInNewContext(script.slice(script.indexOf('function initDialogs()'), script.indexOf('function detectRegion()')) + '\ninitDialogs();', context);
  function openMenu() {
    let prevented = false;
    trigger.emit('click', { preventDefault() { prevented = true; } });
    assert.ok(prevented);
    assert.ok(menu.open);
    assert.equal(trigger.attributes['aria-expanded'], 'true');
    assert.equal(document.body.style.overflow, 'hidden');
  }
  function assertClosed() {
    assert.equal(menu.open, false);
    assert.equal(trigger.attributes['aria-expanded'], 'false');
    assert.equal(document.body.style.overflow, '');
  }
  openMenu();
  closeButton.emit('click');
  assertClosed();
  for (const link of links) {
    openMenu();
    let prevented = false;
    link.emit('click', { preventDefault() { prevented = true; } });
    assert.equal(prevented, false, 'must preserve normal link navigation');
    assertClosed();
  }
  openMenu();
  menu.close(); // Native Escape fires the same close event.
  assertClosed();
  assert.ok(recorded.every(event => event.type === 'site:dialog_open' && event.detail.dialog_id === 'menu'));
});
