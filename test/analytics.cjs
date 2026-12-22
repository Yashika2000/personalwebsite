const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { spawn } = require('node:child_process');
const source = fs.readFileSync('public/js/analytics.js', 'utf8');

class Element {
  constructor(selectors = [], attributes = {}, parents = {}) {
    this.selectors = new Set(selectors);
    this.attributes = attributes;
    this.parents = parents;
    this.dataset = {};
  }
  matches(selector) { return this.selectors.has(selector); }
  closest(selector) { return selector === 'a, button' ? this : this.parents[selector] || null; }
  getAttribute(key) { return this.attributes[key] ?? null; }
  hasAttribute(key) { return key in this.attributes; }
}

function setup(id = 'G-3SRKM0WMTZ', pageUrl = 'https://example.com/book') {
  const handlers = {};
  const scripts = [];
  const context = {
    window: {}, Element, URL, location: new URL(pageUrl),
    document: {
      title: 'Seasons Between Us',
      querySelector(selector) {
        if (selector === 'meta[name="ga-measurement-id"]') return id ? { content: id } : null;
        if (selector.includes('aria-pressed')) return { dataset: { region: 'jp' } };
        return null;
      },
      createElement() { return {}; },
      head: { append(script) { scripts.push(script); } },
      addEventListener(type, handler) { handlers[type] = handler; },
    },
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return {
    context, scripts, handlers,
    click(element) { handlers.click({ target: element }); },
    events() { return Array.from(context.window.dataLayer || [], args => Array.from(args)).filter(args => args[0] === 'event'); },
  };
}

function link(url, extra = [], attributes = {}, parents = {}) {
  return new Element(['a[href]', ...extra], { href: url, ...attributes }, parents);
}

test('initializes one tag and uses automatic page views, including on repeated initialization', () => {
  const app = setup();
  vm.runInContext(source, app.context);
  assert.equal(app.scripts.length, 1);
  assert.match(app.scripts[0].src, /G-3SRKM0WMTZ$/);
  const commands = app.context.window.dataLayer.map(args => Array.from(args));
  assert.equal(commands.filter(args => args[0] === 'config').length, 1);
  assert.equal(commands[1][2].page_title, 'Seasons Between Us');
  assert.equal(app.events().length, 0, 'must not emit a second manual page_view');
});

test('preserves inbound campaign tags for GA4 session attribution', () => {
  const url = 'https://example.com/book?utm_source=instagram&utm_medium=social&utm_campaign=book_launch&gclid=test';
  const app = setup('G-3SRKM0WMTZ', url);
  const config = app.context.window.dataLayer.find(args => args[0] === 'config');
  assert.equal(config[2].page_location, url);
  app.click(link('/contact'));
  assert.equal(app.events()[0][2].page_path, '/book');
});

test('book funnel distinguishes buy, region, successful dialog views and outbound formats', () => {
  const app = setup();
  app.click(new Element(['[data-dialog-open="buy"]'], {}, { '.buy-bar': {} }));
  const region = new Element(['#buy [data-region]']);
  region.dataset.region = 'us';
  app.click(region);
  app.handlers['site:dialog_open']({ detail: { dialog_id: 'buy' } });
  const store = link('https://www.amazon.co.jp/dp/BOOK?ref=secret#fragment', ['#buy [data-format]']);
  store.dataset.format = 'paperback';
  app.click(store);
  const events = app.events();
  assert.deepEqual(events.map(args => args[1]), ['book_buy_tap_event', 'book_region_tap_event', 'dialog_view', 'book_store_tap_event']);
  assert.equal(events[0][2].placement, 'sticky_bar');
  assert.equal(events[3][2].store, 'amazon');
  assert.equal(events[3][2].book_format, 'paperback');
  assert.equal(events[3][2].book_region, 'jp');
  assert.equal(events[3][2].link_url, 'https://www.amazon.co.jp/dp/BOOK');
});

test('counts CV, both stock portfolios, contact navigation and email without an address payload', () => {
  const app = setup();
  app.click(link('/Yashika_Resume.pdf', [], { download: '' }));
  app.click(link('https://stock.adobe.com/in/contributor/123/Yashika'));
  app.click(link('https://www.shutterstock.com/g/Yashika?rid=123'));
  app.click(link('/contact'));
  app.click(link('mailto:private@example.com', [], {}, { '.contact__direct': {} }));
  const events = app.events();
  assert.deepEqual(events.map(args => args[1]), ['cv_download_tap_event', 'adobe_stock_tap_event', 'shutterstock_tap_event', 'contact_page_tap_event', 'contact_link_tap_button']);
  assert.equal(events[1][2].platform, 'adobe_stock');
  assert.equal(events[2][2].platform, 'shutterstock');
  assert.equal(events[4][2].contact_method, 'email');
  assert.ok(!JSON.stringify(events).includes('private@example.com'));
});

test('each project card, demo and GitHub link has a distinct event, even when reusing the dialog', () => {
  const app = setup();
  const config = {};
  vm.runInNewContext(fs.readFileSync('public/js/config.js', 'utf8').replaceAll('export const', 'var'), config);
  const script = fs.readFileSync('public/js/script.js', 'utf8');
  const renderSource = script.slice(script.indexOf('function renderProject('), script.indexOf('function initWork('));
  const renderer = { $: () => null };
  vm.runInNewContext(renderSource, renderer);
  const dialog = { dataset: {} };
  const slugs = { shigoto: 'shigotojp', journal: 'writers_journal', wallet: 'shinrai_bank' };
  const expected = [];
  for (const project of Object.values(config.PROJECTS)) {
    const slug = slugs[project.id];
    const card = new Element(['[data-project]']);
    card.dataset.project = project.id;
    app.click(card);
    renderer.renderProject(dialog, project);
    assert.equal(dialog.dataset.projectId, project.id);
    app.click(link(project.demoUrl, ['[data-project-demo]'], {}, { '#project': dialog }));
    app.click(link(project.sourceUrl, ['[data-project-source]'], {}, { '#project': dialog }));
    expected.push(`${slug}_tap_event`, `${slug}_demo_tap_event`, `${slug}_github_tap_event`);
  }
  assert.deepEqual(app.events().map(args => args[1]), expected);
  assert.equal(new Set(expected).size, 9);
  assert.ok(app.events().every(args => /^[a-z][a-z0-9_]{0,39}$/.test(args[1])));
});

test('footer links have individual events and never overlap project GitHub events', () => {
  const app = setup();
  const footer = { footer: {} };
  for (const url of ['https://www.linkedin.com/in/yashika/', 'https://www.facebook.com/yashika/', 'https://www.instagram.com/yashika/', 'https://github.com/Yashika2000']) {
    app.click(link(url, [], {}, footer));
  }
  assert.deepEqual(app.events().map(args => args[1]), [
    'footer_linkedin_tap_event', 'footer_facebook_tap_event', 'footer_instagram_tap_event', 'footer_github_tap_event',
  ]);
  assert.ok(app.events().every(args => args[2].placement === 'footer'));
});

test('tracks contact methods and additional buttons separately from successful leads', () => {
  const app = setup();
  for (const url of ['mailto:private@example.com', 'https://www.linkedin.com/in/yashika/', 'https://github.com/Yashika2000']) {
    app.click(link(url, [], {}, { '.contact__direct': {} }));
  }
  assert.deepEqual(app.events().map(args => args[2].contact_method), ['email', 'linkedin', 'github']);
  for (const selector of ['[data-dialog-open="menu"]', '[data-dialog-close]', '#contact-form button[type="submit"]', '[data-send-another]']) {
    app.click(new Element([selector]));
  }
  assert.deepEqual(app.events().slice(3).map(args => args[1]), [
    'menu_open_tap_event', 'dialog_close_tap_event', 'contact_submit_tap_event', 'contact_send_another_tap_event',
  ]);
  assert.ok(!app.events().some(args => args[1] === 'generate_lead'));
});

test('ignores unavailable links and right clicks; one activation yields one event', () => {
  const app = setup();
  app.click(link('#', ['#buy [data-format]']));
  app.click(link('https://www.amazon.com/dp/BOOK', ['#buy [data-format]'], { 'aria-disabled': 'true' }));
  app.handlers.auxclick({ button: 2, target: link('/contact') });
  assert.equal(app.events().length, 0);
  app.click(link('/contact'));
  assert.equal(app.events().length, 1);
  assert.equal(app.handlers.touchstart, undefined);
  app.handlers.auxclick({ button: 1, target: link('/contact') });
  assert.equal(app.events().length, 2);
});

test('records successful contact submission only when explicitly signalled', () => {
  const app = setup();
  assert.equal(app.events().length, 0);
  app.handlers['contact:sent']();
  assert.equal(app.events()[0][1], 'generate_lead');
});

test('missing or failing analytics cannot break link interactions', () => {
  const app = setup(null);
  assert.doesNotThrow(() => app.click(link('/contact')));
  app.context.window.gtag = () => { throw new Error('blocked'); };
  assert.doesNotThrow(() => app.click(link('/contact')));
});

test('actual server serves the analytics tag and script on every page', async () => {
  const port = 40000 + Math.floor(Math.random() * 10000);
  const child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: String(port), GA_MEASUREMENT_ID: 'G-3SRKM0WMTZ' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Server did not start')), 10000);
      child.stdout.once('data', () => { clearTimeout(timeout); resolve(); });
      child.once('error', error => { clearTimeout(timeout); reject(error); });
      child.once('exit', code => { clearTimeout(timeout); reject(new Error(`Server exited: ${code}`)); });
    });
    for (const path of ['/', '/book', '/about', '/work', '/photography', '/contact']) {
      const response = await fetch(`http://127.0.0.1:${port}${path}`);
      assert.equal(response.status, 200, path);
      const html = await response.text();
      assert.equal((html.match(/id="menu"/g) || []).length, 1, `${path}: mobile menu must exist`);
      assert.equal((html.match(/name="ga-measurement-id"/g) || []).length, 1, path);
      assert.ok(html.includes('content="G-3SRKM0WMTZ"'), path);
      assert.equal((html.match(/src="\/js\/analytics.js"/g) || []).length, 1, path);
      if (path === '/book') assert.match(html, /<title>Seasons Between Us/);
    }
    const response = await fetch(`http://127.0.0.1:${port}/js/analytics.js`);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), source);
  } finally {
    child.kill();
  }
});
