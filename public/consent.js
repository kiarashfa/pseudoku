// Cookie bar for Google Analytics. Nothing from Google loads until the visitor accepts.
// Reads the measurement ID from measurement-id.js, which must load before this file.
(function () {
  'use strict';
  // Cookie consent for Google Analytics. Nothing from Google loads before the visitor accepts.
  // One answer is stored for the whole origin, so it covers every project on it.

                                                   

  const KEY = 'kfa-consent';
  const VERSION = 1;
  const DEBUG_KEY = 'kfa-consent-debug';

                  
                      
                            
                                          
                                                         
     
   

  let memory                       = null;
  let started = false;
  let lastPath = '';

  function storage()                 {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  function readConsent()                       {
    const store = storage();
    if (!store) return memory;
    try {
      const raw = store.getItem(KEY);
      if (!raw) return memory;
      const record = JSON.parse(raw)                                      ;
      if (record.v !== VERSION) return null;
      return record.analytics === 'granted' || record.analytics === 'denied'
        ? record.analytics
        : null;
    } catch {
      return null;
    }
  }

  function writeConsent(choice               )       {
    memory = choice;
    try {
      storage()?.setItem(
        KEY,
        JSON.stringify({ v: VERSION, analytics: choice, at: new Date().toISOString() }),
      );
    } catch {
      // Storage is blocked: the answer lasts for this page view only.
    }
  }

  // Local development and tests never report, unless the debug flag is set in localStorage.
  function isLocal()          {
    const host = location.hostname;
    const local =
      host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.localhost');
    if (!local) return false;
    try {
      return window.localStorage.getItem(DEBUG_KEY) !== '1';
    } catch {
      return true;
    }
  }

  // Only the origin and the path are sent: whatever follows a ? or a # stays private.
  function sendPageView()       {
    const path = location.pathname;
    if (path === lastPath) return;
    lastPath = path;
    window.gtag?.('event', 'page_view', {
      page_location: location.origin + path,
      page_title: document.title,
    });
  }

  function startAnalytics(id        )       {
    if (!id || isLocal()) return;
    window[`ga-disable-${id}`] = false;
    if (started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // gtag.js expects the arguments object itself, not an array copy.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', id, { send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false });
    sendPageView();
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.append(script);
    // Pages that change the address without reloading (single-page apps) count as page views too.
    window.addEventListener('popstate', sendPageView);
    for (const method of ['pushState', 'replaceState']         ) {
      const original = history[method];
      history[method] = function (               ...args                                  ) {
        const result = original.apply(this, args);
        queueMicrotask(sendPageView);
        return result;
      };
    }
  }

  function stopAnalytics(id        )       {
    if (id) window[`ga-disable-${id}`] = true;
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0]?.trim() ?? '';
      if (name !== '_ga' && !name.startsWith('_ga_')) continue;
      for (const domain of ['', `; domain=${location.hostname}`, `; domain=.${location.hostname}`]) {
        document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
      }
    }
  }

  // Wires the bar: shows it until an answer exists, applies the answer, and lets any element
  // marked data-consent-open (a "Cookie settings" link) reopen it.
  function initConsent(id        , bar                    )       {
    if (!id || !bar || bar.dataset.consentReady) return;
    bar.dataset.consentReady = '1';

    let hiding = 0;
    const show = () => {
      // Reopened while it is still fading out: the pending hide must not close it again.
      window.clearTimeout(hiding);
      bar.classList.remove('is-out');
      bar.hidden = false;
    };
    const hide = () => {
      window.clearTimeout(hiding);
      bar.classList.add('is-out');
      hiding = window.setTimeout(() => {
        bar.hidden = true;
        bar.classList.remove('is-out');
      }, 250);
    };
    const apply = (choice                      ) => {
      if (choice === 'granted') startAnalytics(id);
      else if (choice === 'denied') stopAnalytics(id);
    };

    const stored = readConsent();
    apply(stored);
    if (stored === null) show();

    bar.addEventListener('click', (event) => {
      const button = (event.target           ).closest             ('[data-consent-choice]');
      if (!button) return;
      const choice = button.dataset.consentChoice === 'granted' ? 'granted' : 'denied';
      writeConsent(choice);
      apply(choice);
      hide();
    });

    document.addEventListener('click', (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('[data-consent-open]')) return;
      event.preventDefault();
      show();
      bar.querySelector             ('[data-consent-choice]')?.focus();
    });

    // Another tab or project page on this origin answered: follow it.
    window.addEventListener('storage', (event) => {
      if (event.key !== KEY) return;
      const choice = readConsent();
      apply(choice);
      if (choice) hide();
    });
  }

  var css = ".consent {\n  position: fixed;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  z-index: 2000;\n  box-sizing: border-box;\n  padding: var(--c-pad) max(16px, calc((100% - var(--c-maxw)) / 2));\n  padding-bottom: calc(var(--c-pad) + env(safe-area-inset-bottom, 0px));\n  background: var(--c-bg);\n  -webkit-backdrop-filter: var(--c-bf);\n  backdrop-filter: var(--c-bf);\n  color: var(--c-fg);\n  font: 400 var(--c-fs) / 1.4 var(--c-font);\n  text-shadow: var(--c-tsh);\n  box-shadow: var(--c-shadow);\n  border-radius: var(--c-rad);\n  text-align: left;\n}\n.consent[hidden] { display: none; }\n.consent:not([hidden]) { animation: consent-in 0.8s cubic-bezier(0.2, 0.8, 0.2, 1); }\n.consent.is-out { opacity: 0; transform: translateY(20px); transition: opacity 0.25s, transform 0.25s; }\n@keyframes consent-in { from { transform: translateY(110%); } }\n@media (prefers-reduced-motion: reduce) {\n  .consent:not([hidden]) { animation: none; }\n  .consent.is-out { transition: none; }\n}\n@media print { .consent { display: none; } }\n.consent--inset { left: 12px; right: 12px; bottom: 12px; --c-maxw: 100000px; padding-inline: 16px; }\n.consent--pill { left: 0; right: 0; margin: 0 auto 14px; width: min(calc(100% - 24px), 880px); --c-maxw: 100000px; padding-inline: 20px; }\n.consent--label { left: 0; right: 0; margin: 0 auto 14px; width: min(calc(100% - 24px), 660px); --c-maxw: 100000px; padding-inline: 18px; }\n.consent-in { display: flex; align-items: center; gap: 16px; }\n.consent-text { flex: 1; margin: 0; }\n.consent-ic { flex: none; display: grid; place-items: center; color: var(--c-acc); }\n.consent-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--c-acc); }\n.consent-lead { display: block; margin-bottom: 1px; font-weight: 700; }\n.consent--lead-accent .consent-lead { color: var(--c-acc); }\n.consent--lead-caps .consent-lead { color: var(--c-acc); font-size: 0.78em; letter-spacing: 0.1em; text-transform: uppercase; }\n.consent-pfx { color: var(--c-acc); font-weight: 700; white-space: pre; }\n.consent-cur { display: inline-block; width: 0.6em; height: 1.05em; margin-left: 5px; vertical-align: -3px; background: var(--c-acc); animation: consent-blink 1s steps(2, start) infinite; }\n@keyframes consent-blink { to { visibility: hidden; } }\n@media (prefers-reduced-motion: reduce) { .consent-cur { animation: none; } }\n.consent-link { color: var(--c-acc); text-decoration: underline; text-underline-offset: 2px; white-space: nowrap; }\n.consent-btns { display: flex; flex: none; align-items: center; gap: 8px; }\n.consent-b {\n  min-height: var(--c-btnh);\n  min-width: var(--c-btnw);\n  padding: 0 14px;\n  border: var(--c-bw) solid var(--c-bline);\n  border-radius: var(--c-brad);\n  background: var(--c-bbg);\n  color: var(--c-bfg);\n  font: 600 var(--c-fs) var(--c-font);\n  cursor: pointer;\n}\n.consent-b:hover { filter: brightness(1.12); }\n.consent-b:focus-visible, .consent-link:focus-visible { outline: 2px solid var(--c-acc); outline-offset: 2px; }\n.consent--up .consent-b { font-size: calc(var(--c-fs) - 1px); letter-spacing: 0.06em; text-transform: uppercase; }\n.consent--ghost .consent-b { min-width: 0; text-decoration: underline; text-underline-offset: 3px; }\n.consent--seg .consent-btns { gap: 0; }\n.consent--seg .consent-b { border-radius: 0; }\n.consent--seg .consent-b:first-child { border-radius: var(--c-brad) 0 0 var(--c-brad); }\n.consent--seg .consent-b:last-child { border-radius: 0 var(--c-brad) var(--c-brad) 0; margin-left: -1px; }\n.consent--links .consent-btns { gap: 6px; }\n.consent--links .consent-b { min-width: 0; min-height: 0; padding: 2px 4px; border: 0; background: none; color: var(--c-fg); text-decoration: underline; text-underline-offset: 3px; }\n.consent--links .consent-b + .consent-b::before { content: '/'; display: inline-block; margin-right: 10px; color: var(--c-muted); text-decoration: none; }\n.consent--emph .consent-b[data-consent-choice='granted'] { border-color: var(--c-accbg); background: var(--c-accbg); color: var(--c-accfg); }\n.consent--key .consent-b { border-bottom-width: 3px; background: linear-gradient(180deg, var(--c-kt), var(--c-kb)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 2px 4px rgba(0, 0, 0, 0.25); }\n.consent--key .consent-b:active { border-bottom-width: 2px; transform: translateY(1px); }\n.consent--br-square .consent-b::before { content: '[ '; }\n.consent--br-square .consent-b::after { content: ' ]'; }\n.consent--br-angle .consent-b::before { content: '< '; }\n.consent--br-angle .consent-b::after { content: ' >'; }\n.consent--br-paren .consent-b::before { content: '( '; }\n.consent--br-paren .consent-b::after { content: ' )'; }\n.consent--links.consent--br-square .consent-b + .consent-b::before { content: '[ '; margin: 0; }\n.consent--links.consent--br-angle .consent-b + .consent-b::before { content: '< '; margin: 0; }\n.consent--bd-top { border-top: 1px solid var(--c-line); }\n.consent--bd-topAccent { border-top: 1px solid var(--c-acc); }\n.consent--bd-thick { border-top: 3px solid var(--c-acc); }\n.consent--bd-outline { border: 1px solid var(--c-line); }\n.consent--bd-outlineAccent { border: 1px solid var(--c-acc); }\n.consent--bd-left { border-left: 4px solid var(--c-acc); }\n.consent--bd-double { border-top: 4px double var(--c-line-s); }\n.consent--bd-grad::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; border-radius: inherit; background: linear-gradient(90deg, var(--c-acc), var(--c-acc2), transparent 88%); }\n@media (max-width: 640px) {\n  .consent--pill { --c-rad: 20px; }\n  .consent-in { flex-flow: row wrap; gap: 8px; }\n  .consent-text { flex: 1 1 100%; }\n  .consent-ic { display: none; }\n  .consent-lead { display: inline; margin: 0; font-size: inherit; letter-spacing: normal; text-transform: none; }\n  .consent--lead-caps .consent-lead { color: var(--c-acc); font-size: inherit; letter-spacing: normal; text-transform: none; }\n  .consent-btns { width: 100%; }\n  .consent-b { flex: 1; min-width: 0; min-height: 34px; }\n  .consent--links .consent-btns { justify-content: flex-start; }\n  .consent--links .consent-b { flex: none; min-height: 0; }\n}\n\n/* Theme: this site has only a dark theme, so these are the only values. */\n.consent {\n  --c-pad: 9px;\n  --c-rad: 0px;\n  --c-maxw: 1180px;\n  --c-fs: 12px;\n  --c-font: system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;\n  --c-btnh: 30px;\n  --c-btnw: 91px;\n  --c-brad: 2px;\n  --c-bw: 1px;\n  --c-bg: #191e26;\n  --c-bf: none;\n  --c-fg: #ecebe8;\n  --c-muted: #a8a9aa;\n  --c-acc: #78d8f8;\n  --c-acc2: #2a6fb0;\n  --c-line: rgba(236,235,232,0.16);\n  --c-line-s: rgba(236,235,232,0.38);\n  --c-shadow: 0 -4px 16px rgba(0,0,0,.14);\n  --c-tsh: none;\n  --c-bbg: transparent;\n  --c-bfg: #ecebe8;\n  --c-bline: rgba(236,235,232,0.4);\n  --c-accbg: #78d8f8;\n  --c-accfg: #111111;\n  --c-kt: transparent;\n  --c-kb: transparent;\n}";
  var html = "<div class=\"consent consent--edge consent--bd-topAccent consent--emph consent--lead-caps consent--br-angle\" data-consent role=\"region\" aria-label=\"Cookie consent\" hidden><div class=\"consent-in\"><p class=\"consent-text\"><strong class=\"consent-lead\"><span class=\"consent-pfx\">//&nbsp;</span>Refinement department notice</strong> This website uses Google Analytics to measure traffic. Please indicate your preference below. The cookie is set only with your consent, and you may revise it at any time. Your cooperation is appreciated. <a class=\"consent-link\" href=\"#privacy\">Privacy</a><span class=\"consent-cur\"></span></p><div class=\"consent-btns\"><button type=\"button\" class=\"consent-b\" data-consent-choice=\"denied\">Reject</button><button type=\"button\" class=\"consent-b\" data-consent-choice=\"granted\">Accept</button></div></div></div>";
  function mount() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    var holder = document.createElement('div');
    holder.innerHTML = html;
    var bar = holder.firstElementChild;
    document.body.appendChild(bar);
    initConsent(window.GA_MEASUREMENT_ID, bar);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
