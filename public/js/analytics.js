/* GA4 tracking shared by every page. Clicks cover mouse, touch and keyboard activation. */
(() => {
  if (window.siteAnalyticsInitialized) return;
  window.siteAnalyticsInitialized = true;

  const measurementId = document.querySelector('meta[name="ga-measurement-id"]')?.content;
  const debug = document.querySelector('meta[name="ga-debug"]')?.content === 'true';
  if (measurementId) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    // The config command sends one page_view; do not also send it manually.
    window.gtag('config', measurementId, {
      // Preserve campaign parameters (UTMs, click IDs) for source attribution.
      page_location: location.href,
      page_title: document.title,
      ...(debug ? { debug_mode: true } : {}),
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.append(script);
  }

  function track(name, parameters = {}) {
    // Also works with a gtag installed separately on the live site.
    if (typeof window.gtag !== 'function') return;
    try {
      window.gtag('event', name, {
        page_path: location.pathname,
        ...parameters,
        ...(debug ? { debug_mode: true } : {}),
      });
    } catch { /* Analytics must never interrupt navigation or a download. */ }
  }

  function placement(element) {
    if (element.closest('.buy-bar')) return 'sticky_bar';
    if (element.closest('dialog')) return 'dialog';
    if (element.closest('header')) return 'header';
    if (element.closest('footer')) return 'footer';
    return 'page_content';
  }

  // Keep readable event names even though the original card IDs are shorter.
  const projectNames = { shigoto: 'shigotojp', journal: 'writers_journal', wallet: 'shinrai_bank' };
  const footerPlatforms = {
    'www.linkedin.com': 'linkedin', 'www.facebook.com': 'facebook',
    'www.instagram.com': 'instagram', 'github.com': 'github',
  };

  function onClick(event) {
    if (!(event.target instanceof Element)) return;
    const element = event.target.closest('a, button');
    if (!element || element.disabled || element.getAttribute('aria-disabled') === 'true') return;
    const common = { placement: placement(element) };

    if (element.matches('[data-dialog-open="buy"]')) {
      track('book_buy_tap_event', { ...common, book_title: 'Seasons Between Us' });
      return;
    }
    if (element.matches('#buy [data-region]')) {
      track('book_region_tap_event', { ...common, book_region: element.dataset.region });
      return;
    }
    if (element.matches('.gallery__item')) {
      const image = element.querySelector('img');
      track('photo_tap_event', { ...common, photo_path: image?.getAttribute('src') });
      return;
    }
    if (element.matches('[data-project]')) {
      const project = projectNames[element.dataset.project];
      if (project) track(`${project}_tap_event`, { ...common, project_id: project });
      return;
    }
    if (element.matches('[data-dialog-open="menu"]')) {
      track('menu_open_tap_event', common);
      return;
    }
    if (element.matches('[data-dialog-close]')) {
      track('dialog_close_tap_event', { ...common, dialog_id: element.closest('dialog')?.id });
      return;
    }
    if (element.matches('#contact-form button[type="submit"]')) {
      track('contact_submit_tap_event', common);
      return;
    }
    if (element.matches('[data-send-another]')) {
      track('contact_send_another_tap_event', common);
      return;
    }
    if (!element.matches('a[href]')) return;
    const href = element.getAttribute('href');
    if (!href || href === '#') return;
    const url = new URL(href, location.href);
    if (element.matches('#buy [data-format]')) {
      const region = document.querySelector('#buy [data-region][aria-pressed="true"]');
      track('book_store_tap_event', {
        ...common, book_title: 'Seasons Between Us',
        book_format: element.dataset.format,
        book_region: region?.dataset.region || 'unknown',
        store: /(^|\.)amazon\./.test(url.hostname) ? 'amazon' : url.hostname,
        link_url: url.origin + url.pathname,
      });
    } else if (element.hasAttribute('download') && /\.pdf$/i.test(url.pathname)) {
      track('cv_download_tap_event', { ...common, file_name: url.pathname.split('/').pop() });
    } else if (element.matches('[data-project-demo]') || element.matches('[data-project-source]')) {
      const project = projectNames[element.closest('#project')?.dataset.projectId];
      const destination = element.matches('[data-project-demo]') ? 'demo' : 'github';
      if (project) track(`${project}_${destination}_tap_event`, {
        ...common, project_id: project, link_type: destination, link_url: url.origin + url.pathname,
      });
    } else if (element.closest('footer')) {
      const platform = footerPlatforms[url.hostname];
      if (platform) track(`footer_${platform}_tap_event`, { ...common, platform, link_url: url.origin + url.pathname });
    } else if (url.hostname === 'stock.adobe.com' || /(^|\.)shutterstock\.com$/.test(url.hostname)) {
      const platform = url.hostname === 'stock.adobe.com' ? 'adobe_stock' : 'shutterstock';
      track(`${platform}_tap_event`, {
        ...common, platform,
        link_url: url.origin + url.pathname,
      });
    } else if (element.closest('.contact__direct')) {
      // Identify the method without sending an email address or form contents.
      const method = url.protocol === 'mailto:' ? 'email'
        : /(^|\.)linkedin\.com$/.test(url.hostname) ? 'linkedin'
        : url.hostname === 'github.com' ? 'github' : 'other';
      track('contact_link_tap_button', { ...common, contact_method: method });
    } else if (url.origin === location.origin && !href.startsWith('#')) {
      track(url.pathname === '/contact' ? 'contact_page_tap_event' : 'navigation_tap_event', {
        ...common, destination_path: url.pathname,
      });
    }
  }

  // A single delegated click handler prevents touch + click double counting.
  document.addEventListener('click', onClick, true);
  // Middle-click also opens a destination; right-click merely opens a menu.
  document.addEventListener('auxclick', (event) => { if (event.button === 1) onClick(event); }, true);
  document.addEventListener('contact:sent', () => track('generate_lead', { form_name: 'contact' }));
  document.addEventListener('site:dialog_open', (event) => {
    const id = event.detail?.dialog_id;
    if (['buy', 'project', 'lightbox', 'menu'].includes(id)) track('dialog_view', { dialog_id: id });
  });
})();
