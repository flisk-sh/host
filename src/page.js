import { FAVICON_PATH } from './favicon.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const CSS = `
@font-face{font-family:Handjet;src:url(/assets/handjet.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{color-scheme:light dark;--paper:light-dark(#fcfbf8,#10110f);--alt:light-dark(#f4f3ee,#161815);--card:light-dark(#fff,#1c1f1b);--ink:light-dark(#12130f,#f2f2ea);--dim:light-dark(#5b5e54,#a9aca0);--line:light-dark(#e3e1d8,#2b2e29);--dot:light-dark(#d9d6cb,#2c302a);--acc:light-dark(#2b54e0,#9dbaff);--green:light-dark(#15803d,#4ade80);--red:light-dark(#b42318,#f97066);--pill-line:var(--line);--pill-bg:transparent;--mono:'JetBrains Mono',ui-monospace,Menlo,monospace;--sans:'Flisk Sans',system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;--head:var(--sans);--ease:cubic-bezier(.2,.8,.2,1);--pad:clamp(20px,5.6vw,72px)}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*::before,*::after{animation:none!important;transition:none!important}}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.5 var(--sans);-webkit-font-smoothing:antialiased;overflow-x:clip}
.skip{position:absolute;left:-9999px;top:8px;z-index:99;padding:8px 14px;background:var(--ink);color:var(--paper);text-decoration:none;font-weight:600}.skip:focus{left:8px;outline:2px solid var(--acc);outline-offset:2px}
a{color:inherit}.m{font-family:var(--mono);text-transform:uppercase;letter-spacing:.06em;font-size:12px}
.frame{max-width:1120px;margin:0 auto;padding:0 0 64px}.pad{padding:0 24px}:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.hd{position:relative;z-index:20;background:color-mix(in srgb,var(--paper) 84%,transparent);border-bottom:1px solid var(--line)}@media (min-width:981px){html{scroll-padding-top:88px}.hd{position:sticky;top:0;backdrop-filter:blur(16px)}}
.top{display:flex;align-items:center;gap:8px;height:64px;max-width:1280px;margin:0 auto;padding:0 calc(var(--pad) - 8px);position:relative}
.top.m{text-transform:none;letter-spacing:0;font:14px/1.3 var(--sans)}
.top .brand{display:flex;align-items:center;padding:0 12px 0 8px;text-decoration:none;font:600 17px/1 var(--head);letter-spacing:-.02em}
.top .swp{display:flex;align-items:center}
.swp span{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:3px;gap:3px}
.swp a{display:inline-flex;align-items:center;gap:7px;border-radius:999px;padding:5px 11px;text-decoration:none;color:var(--dim);transition:background .15s,color .15s}
.swp a:hover{color:var(--ink)}
.swp a.on{background:var(--ink);color:var(--paper)}
.swp a i{display:none}
.top nav{display:flex;gap:22px;align-items:center;padding:0 20px;margin-left:auto;min-width:0;overflow-x:auto;scrollbar-width:none}
.top nav a{position:relative;text-decoration:none;padding:21px 0;white-space:nowrap}
.top nav a::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:2px;background:var(--acc);transform:scaleX(0);transform-origin:left;transition:transform .18s}
.top nav a:hover::after,.top nav a[aria-current]::after{transform:scaleX(1)}
.top .cta{display:flex;align-items:center;gap:8px;padding:10px 16px;border:1px solid var(--ink);border-radius:9px;background:var(--ink);color:var(--paper);font-weight:500;text-decoration:none;white-space:nowrap}
.top .cta i{font-style:normal;display:inline-block;transition:transform .18s}.top .cta:hover i{transform:translateX(4px)}
/* Language picker: a pill before the CTA. Plain <details>, so it works without script; the script below closes it on Escape or an outside click. */
.top .lang{position:relative;align-self:center;flex:0 0 auto;margin:0 12px 0 0}
.top .lang>summary{list-style:none;display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 12px 0 10px;white-space:nowrap;cursor:pointer;border:1px solid var(--pill-line);border-radius:9px;background:var(--pill-bg);color:var(--ink);transition:background .15s,border-color .15s}
.top .lang>summary::-webkit-details-marker{display:none}
.top .lang>summary svg{width:14px;height:14px;flex-shrink:0;fill:none;stroke:currentColor;stroke-width:1.2}
.top .lang>summary:hover,.top .lang[open]>summary{background:var(--card);border-color:var(--ink)}
.top .lang>summary:focus-visible,.lang-menu a:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.lang-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:20;display:none;min-width:11rem;padding:6px 0;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 20px 40px -24px #0009;text-transform:none;letter-spacing:0;font-size:14px}
.top .lang[open] .lang-menu{display:block}
.lang-menu a{display:flex;justify-content:space-between;gap:14px;padding:8px 14px;white-space:nowrap;text-decoration:none;color:var(--ink)}
.lang-menu a:hover{background:var(--paper)}
.lang-menu a[aria-current="true"]{color:var(--acc)}
.lang-menu a[aria-current="true"]::after{content:"\\2713"}
@media (max-width:600px){.top{height:auto;flex-wrap:wrap;padding:0 8px;row-gap:0}.top .brand{height:54px;padding:0 8px}.top nav{order:4;flex:none;width:100%;margin:0;padding:0 8px;gap:18px;border-top:1px solid var(--line);overflow-x:auto;scrollbar-width:none}.top nav a{padding:12px 0;white-space:nowrap}.top .lang{margin:0 4px 0 auto}.top .cta{padding:8px 13px}.top .swp{display:none}}
/* Between 601px and 980px the product switcher moves to its own full-width row, so the bar holds the nav, the language pill and the CTA.
   On a phone it is left out: Fleet is in the Flisk bar, in the footer and at the end of the page. */
@media (max-width:980px) and (min-width:601px){.top{height:auto;flex-wrap:wrap}.top .brand{height:56px}.top .swp{order:3;width:100%;border-top:1px solid var(--line);padding:8px 0}.swp span{display:flex;width:100%}.swp a{flex:1;justify-content:center;padding:7px 4px}.top nav{flex:1;min-width:0;overflow-x:auto;scrollbar-width:none;padding:0 12px}}
h1{font:450 clamp(36px,4.4vw,56px)/1.06 var(--head);letter-spacing:-.016em;margin:48px 0 16px;text-wrap:balance}h2{font:450 clamp(24px,2.6vw,32px)/1.15 var(--head);letter-spacing:-.016em;margin:72px 0 20px}
.lede{max-width:640px;color:var(--dim);font-size:18px}
.quiet{display:inline-flex;align-items:center;min-height:52px;padding:10px 24px;border:1px solid var(--line);border-radius:11px;background:var(--card);font-size:17px;font-weight:500;text-decoration:none}.quiet:hover{border-color:var(--ink)}
.tag{display:inline-block;font:500 11px/1 var(--mono);text-transform:uppercase;padding:5px 9px;border:1px solid var(--line);border-radius:999px;white-space:nowrap}.tag.use{background:var(--green);color:var(--paper);border-color:var(--green)}
pre{background:#0a0a0e;color:#e8e8e0;padding:16px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 var(--mono)}
ol{padding-left:20px;max-width:820px}li{margin:6px 0}code{font-family:var(--mono);font-size:13px}
.note{color:var(--dim);font-size:13px;margin-top:28px}
.btn-key{display:inline-flex;align-items:center;gap:12px;min-height:52px;background:var(--ink);color:var(--paper);font-weight:500;font-size:17px;padding:10px 24px;border:1px solid var(--ink);border-radius:11px;text-decoration:none;transition:transform .25s var(--ease),box-shadow .25s}.btn-key::after{content:'→';transition:transform .3s var(--ease)}.btn-key:hover{transform:translateY(-2px);box-shadow:0 14px 26px -16px #000b}.btn-key:hover::after{transform:translateX(4px)}
@property --next-cta-angle{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes next-cta-spin{to{--next-cta-angle:360deg}}
.next-cta{border:2px solid transparent;background:linear-gradient(var(--ink),var(--ink)) padding-box,conic-gradient(from var(--next-cta-angle),#ef4444,#f59e0b,#eab308,#22c55e,#3b82f6,#8b5cf6,#ef4444) border-box;animation:next-cta-spin 3s linear infinite}.next-cta:hover{background:linear-gradient(var(--ink),var(--ink)) padding-box,conic-gradient(from var(--next-cta-angle),#ef4444,#f59e0b,#eab308,#22c55e,#3b82f6,#8b5cf6,#ef4444) border-box}
@media (prefers-reduced-motion:reduce){.next-cta{animation:none;--next-cta-angle:135deg}}
@media (max-width:640px){.pad{padding:0 16px}h1{font-size:34px}.lede{font-size:16.5px}}
`;

// Primary button: GitHub sign-in, then straight to the keys page. /auth/start ignores the utm params.
export const FREE_KEY_HREF = '/auth/start?next=%2Fconsole%3Fsection%3Dkeys&utm_source=host&utm_medium=cta&utm_campaign=free-key';

// The standard Flisk second-level header (same as fleet's topbar in flisk-sh/fleet src/page.js): keep the two in step.
// The languages this site serves, English first. Only the home page has a Chinese version; any other
// page links the other language to its home page. Nothing here picks a language from the browser.
export const SITE_LANGS = [
  { code: 'en', lang: 'en', hreflang: 'en', native_name: 'English', short: 'EN', home_path: '/' },
  { code: 'zh', lang: 'zh-Hans', hreflang: 'zh', native_name: '中文', short: '中文', home_path: '/zh/' },
];

// The language pill: its current language is the summary label. The current language's row links to
// this same page (`here`, the page path, or that language's home page when none is given); every other
// row links to that language's home page.
export const langPill = (current = 'en', here = '') => {
  const cur = SITE_LANGS.find((l) => l.code === current) || SITE_LANGS[0];
  const globe = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><ellipse cx="8" cy="8" rx="2.8" ry="6.5"/><path d="M1.5 8h13M2.5 4.8h11M2.5 11.2h11"/></svg>';
  return `<details class="lang"><summary aria-label="Language">${globe}<span>${esc(cur.short)}</span></summary>` +
    `<div class="lang-menu">${SITE_LANGS.map((l) => {
      const isCur = l.code === cur.code;
      const href = isCur ? here || l.home_path : l.home_path;
      return `<a href="${esc(href)}" hreflang="${esc(l.hreflang)}" lang="${esc(l.lang)}"${isCur ? ' aria-current="true"' : ''}>${esc(l.native_name)}</a>`;
    }).join('')}</div></details>` +
    `<script>(()=>{const d=document.querySelector('.top details.lang');if(!d)return;document.addEventListener('click',e=>{if(d.open&&!d.contains(e.target))d.open=false});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&d.open){d.open=false;d.querySelector('summary').focus()}})})();</script>`;
};

export const topbar = ({ name, nav, cta, sw = [], current = '', lang = 'en', path = '' }) =>
  `<div class="hd"><div class="top m"><a class="brand" href="/" aria-label="${esc(name)} home"><b>${esc(name)}</b></a>` +
  (sw.length ? `<div class="swp"><span aria-label="Flisk pod products">${sw.map(([href, label, on]) => `<a${on ? ' class="on" aria-current="true"' : ''} href="${esc(href)}"><i></i>${esc(label)}</a>`).join('')}</span></div>` : '') +
  `<nav aria-label="${esc(name)}">${nav.map(([href, label, cls = '']) => `<a${cls ? ` class="${cls}"` : ''} href="${esc(href)}"${href === current ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('')}</nav>` +
  langPill(lang, path) +
  `<span data-flisk-login hidden></span>` +
  `<a class="cta" href="${esc(cta[0])}">${esc(cta[1])} <i aria-hidden="true">→</i></a></div></div>`;

export const SWITCH = (on) => [['https://fleet.flisk.si', 'fleet', on === 'fleet'], ['https://fleet.flisk.si/podlytics', 'podlytics'], ['/', 'host', on === 'host']];
export const SITE_NAV = [['/rating', 'Rating'], ['/#setup', 'Set up'], ['/developers', 'API'], ['https://inference.flisk.si', 'Inference'], ['https://github.com/flisk-sh/fleet/tree/main/fleetd', 'fleetd']];
// One stylesheet (https://flisk.si/assets/fonts/flisk-sans.css) declares Flisk Sans and JetBrains Mono; the files load from raw.githubusercontent.com.
// ?v=2 is the copy that has the code font; a browser may still hold the ?v=1 copy without it.
export const FLISK_SANS = '<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">';
export const FONTS = FLISK_SANS;
export const FONT_PRECONNECT = '';
const HOST_IMAGE = 'https://raw.githubusercontent.com/flisk-sh/flisk-emoji/main/apps/png/host-512.png';
const THEME_COLOR_META = '<meta name="theme-color" content="#fcfbf8"><meta name="theme-color" content="#fcfbf8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#10110f" media="(prefers-color-scheme: dark)">';
const headMetadata = ({ title, description = '', canonical = '', noindex = false, alternates = '' }) =>
  `${THEME_COLOR_META}<title>${esc(title)}</title>${description ? `\n<meta name="description" content="${esc(description)}">` : ''}${noindex ? '\n<meta name="robots" content="noindex">' : ''}` +
  (canonical ? `
<link rel="canonical" href="${esc(canonical)}">${alternates}
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${HOST_IMAGE}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${HOST_IMAGE}">` : '');
// Our own page counter, the Flisk header and the Flisk footer: every page of this site loads the shared ones and has none of its own.
export const FLISK_SCRIPTS = '<script defer data-domain="host.flisk.si" src="https://flisk.sh/a.js"></script><script src="https://flisk.si/assets/bar.js" data-product="Host" data-icon="host" data-accent="#2b54e0" data-free-key data-key-url="/console?section=keys" data-text="Free places to run your own agent pods." defer></script><script src="https://flisk.si/assets/footer.js" defer></script>';
// Every page of this site: the head, the shared Flisk scripts, the header, then `body`. `head` is what one page adds to its <head>.
export const htmlPage = ({ lang = 'en', meta, css = '', head = '', header, body }) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${headMetadata(meta)}
<link rel="icon" href="${FAVICON_PATH}"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONT_PRECONNECT}${FONTS}<style>${CSS}${css}</style>${FLISK_SCRIPTS}${head}</head><body><a class="skip" href="#main">Skip to content</a>
${topbar({ name: 'Host', sw: SWITCH('host'), nav: SITE_NAV, ...header })}${body}</body></html>`;

// A page in one column with the standard header. Cabinet pages pass noindex.
export const shell = ({ title, description = '', canonical = '', body, extraCss = '', noindex = false, cta = ['/console', 'Console'], path = '' }) =>
  htmlPage({ meta: { title, description, canonical, noindex }, css: extraCss, header: { cta, path }, body: `<div class="frame"><div id="main" tabindex="-1">${body}</div></div>` });

const RATING_CSS = `
.rt{width:100%;border-collapse:collapse;border:1px solid var(--line);background:var(--card);font-size:14px}
.rt th,.rt td{padding:9px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
.rt th{font:500 11px/1.2 var(--mono);text-transform:uppercase;letter-spacing:.05em;background:var(--paper)}
.rt td.n{font-family:var(--mono);text-align:right}.rt .sc{font:600 20px/1 var(--head)}
.rt tr.both td{background:color-mix(in srgb,var(--green) 12%,var(--card))}
.y{color:var(--green);font-weight:600}.no{color:var(--red);font-weight:600}.q{color:var(--dim)}
.rt small{display:block;color:var(--dim);font-size:12px;margin-top:3px}
.wrap{overflow-x:auto;margin:0 -16px;padding:0 16px}
.flt{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 14px}.flt label{display:inline-flex;gap:6px;align-items:center;border:1px solid var(--line);border-radius:999px;padding:6px 10px;background:var(--card);cursor:pointer}
@media (max-width:700px){.rt .hide{display:none}}
`;
const yn = (v, yes, no) => (v === true ? `<span class="y">${yes}</span>` : v === false ? `<span class="no">${no}</span>` : '<span class="q">?</span>');

export function ratingPage(rows, rated) {
  const body = rows
    .map(
      (s, i) => `<tr class="${s.card === false && s.link === true ? 'both' : ''}" data-card="${s.card === false ? 1 : 0}" data-link="${s.link === true ? 1 : 0}">
<td class="n">${i + 1}</td><td><a href="${esc(s.url)}" rel="noopener"><b>${esc(s.name)}</b></a>${s.inFleet ? ' <span class="tag">in fleet</span>' : ''}<small>${esc(s.note || '')}</small></td>
<td>${yn(s.card === null || s.card === undefined ? null : !s.card, 'No card', 'Card')}<small>${esc(s.credit || '')}</small></td>
<td>${yn(s.link, 'Link', 'No link')}<small>${esc(s.linkHow || '')}</small></td>
<td class="hide">${esc(s.price || '?')}</td><td class="n"><span class="sc">${s.score}</span></td></tr>`,
    )
    .join('\n');
  return shell({
    path: '/rating',
    canonical: 'https://host.flisk.si/rating',
    title: 'Sandbox rating: no card, with a link',
    description: 'Hosted sandbox providers ranked by two things: can you start with no credit card, and does the sandbox give you a public link to your app.',
    extraCss: RATING_CSS,
    body: `<main class="pad">
<h1>Sandboxes with no card and a link.</h1>
<p class="lede">Every hosted sandbox we know, ranked by the two things that matter for a free pod: can you start <b>without a credit card</b>, and does the sandbox give you a <b>public link</b> to the app inside it, the way Upstash Box does. Green rows have both.</p>
<div class="flt m"><label><input type="checkbox" id="fc"> No card only</label><label><input type="checkbox" id="fl"> Link only</label></div>
<div class="wrap"><table class="rt"><thead><tr><th>#</th><th>Provider</th><th>Card</th><th>Sandbox link</th><th class="hide">2 vCPU · 4 GiB / h</th><th>Score</th></tr></thead><tbody>
${body}
</tbody></table></div>
<p class="note">Score out of 100: no card 50, link 40, free credit up to 10 ($1 a point). "?" means the vendor's pages did not say; it scores less than a yes. Read from each vendor's own pricing, sign-up and docs pages on ${esc(rated)}, not tried by sign-up unless the provider is marked "in fleet". Inspired by <a href="https://orble.tech/sandboxes" rel="noopener">orble.tech/sandboxes</a>. As JSON: <a href="/v1/sandbox-rating">/v1/sandbox-rating</a>.</p>
</main>
<script>(()=>{const c=document.getElementById('fc'),l=document.getElementById('fl');const f=()=>document.querySelectorAll('.rt tbody tr').forEach(r=>{r.hidden=(c.checked&&r.dataset.card!=='1')||(l.checked&&r.dataset.link!=='1')});c.onchange=l.onchange=f})();</script>`,
  });
}
