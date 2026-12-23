import { FAVICON_PATH } from './favicon.js';
import { HOSTS, LABEL, CHECKED } from './hosts.js';
import { ZH_HOSTS, ZH_LABEL } from './zh.js';
import en from './copy/en.json' with { type: 'json' };
import zh from './copy/zh.json' with { type: 'json' };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const CSS = `
:root{--paper:#f7f5e4;--card:#fffef6;--ink:#171715;--dim:#5a594f;--green:#16a34a;--red:#b42318;--pill-line:rgba(23,23,21,.2);--pill-bg:rgba(23,23,21,.04);--mono:'JetBrains Mono',ui-monospace,Menlo,monospace;--sans:'Flisk Sans',system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;--head:var(--sans);--line:rgba(23,23,21,.14)}
@media (prefers-color-scheme:dark){:root{--paper:#121210;--card:#1a1a17;--ink:#f1efe0;--dim:#b4b3a6;--green:#4ade80;--red:#f97066;--pill-line:rgba(255,255,255,.2);--pill-bg:rgba(255,255,255,.05);--line:rgba(241,239,224,.16)}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.55 var(--sans)}
.skip{position:absolute;left:-9999px;top:8px;z-index:99;padding:8px 14px;background:var(--ink);color:var(--paper);text-decoration:none;font-weight:600}.skip:focus{left:8px;outline:2px solid var(--green);outline-offset:2px}
a{color:inherit}.m{font-family:var(--mono);text-transform:uppercase;letter-spacing:.06em;font-size:12px}
.frame{max-width:1120px;margin:0 auto;padding:0 0 64px}.pad{padding:0 24px}a:focus-visible{outline:2px solid var(--green);outline-offset:2px}
.top{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--line);height:60px;padding:0 16px;position:relative}
.top.m{text-transform:none;letter-spacing:0;font:14px/1.3 var(--sans)}
.top .brand{display:flex;align-items:center;padding:0 12px 0 8px;text-decoration:none;font:600 19px/1 var(--head);letter-spacing:-.02em}
.top .swp{display:flex;align-items:center}
.swp span{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:3px;gap:3px}
.swp a{display:inline-flex;align-items:center;gap:7px;border-radius:999px;padding:5px 11px;text-decoration:none;color:var(--dim);transition:background .15s,color .15s}
.swp a:hover{color:var(--ink)}
.swp a.on{background:var(--ink);color:var(--paper)}
.swp a i{display:none}
.top nav{display:flex;gap:22px;align-items:center;padding:0 20px;margin-left:auto;min-width:0;overflow-x:auto;scrollbar-width:none}
.top nav a{position:relative;text-decoration:none;padding:19px 0;white-space:nowrap}
.top nav a::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:2px;background:var(--green);transform:scaleX(0);transform-origin:left;transition:transform .18s}
.top nav a:hover::after,.top nav a[aria-current]::after{transform:scaleX(1)}
.top .cta{display:flex;align-items:center;gap:8px;padding:8px 16px;border:1px solid var(--line);border-radius:999px;color:var(--ink);font-weight:500;text-decoration:none;white-space:nowrap}
.top .cta i{font-style:normal;display:inline-block;transition:transform .18s}.top .cta:hover i{transform:translateX(4px)}.top .cta:hover{border-color:var(--ink)}
/* Language picker: a pill before the CTA. Plain <details>, so it works without script; the script below closes it on Escape or an outside click. */
.top .lang{position:relative;align-self:center;flex:0 0 auto;margin:0 12px 0 0}
.top .lang>summary{list-style:none;display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 12px 0 10px;white-space:nowrap;cursor:pointer;border:1px solid var(--pill-line);border-radius:999px;background:var(--pill-bg);color:var(--ink);transition:background .15s,border-color .15s}
.top .lang>summary::-webkit-details-marker{display:none}
.top .lang>summary svg{width:14px;height:14px;flex-shrink:0;fill:none;stroke:currentColor;stroke-width:1.2}
.top .lang>summary:hover,.top .lang[open]>summary{background:var(--card);border-color:var(--ink)}
.top .lang>summary:focus-visible,.lang-menu a:focus-visible{outline:2px solid var(--green);outline-offset:2px}
.lang-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:20;display:none;min-width:11rem;padding:6px 0;background:var(--card);border:1px solid var(--ink);text-transform:none;letter-spacing:0;font-size:14px}
.top .lang[open] .lang-menu{display:block}
.lang-menu a{display:flex;justify-content:space-between;gap:14px;padding:8px 14px;white-space:nowrap;text-decoration:none;color:var(--ink)}
.lang-menu a:hover{background:var(--paper)}
.lang-menu a[aria-current="true"]{color:var(--green)}
.lang-menu a[aria-current="true"]::after{content:"\\2713"}
@media (max-width:600px){.top{height:auto;flex-wrap:wrap;padding:0 8px;row-gap:0}.top .brand{height:54px;padding:0 8px}.top nav{order:4;flex:none;width:100%;margin:0;padding:0 8px;gap:18px;border-top:1px solid var(--line);overflow-x:auto;scrollbar-width:none}.top nav a{padding:12px 0;white-space:nowrap}.top .lang{margin:0 4px 0 auto}.top .cta{padding:8px 13px}.top .swp{order:3;width:100%;border-top:1px solid var(--line);padding:8px 4px}.swp span{display:flex;width:100%}.swp a{flex:1;justify-content:center;padding:7px 4px}}
/* Between 601px and 980px the product switcher moves to its own full-width row, so the bar holds the nav, the language pill and the CTA. */
@media (max-width:980px) and (min-width:601px){.top{height:auto;flex-wrap:wrap}.top .brand{height:56px}.top .swp{order:3;width:100%;border-top:1px solid var(--line);padding:8px 0}.swp span{display:flex;width:100%}.swp a{flex:1;justify-content:center;padding:7px 4px}.top nav{flex:1;min-width:0;overflow-x:auto;scrollbar-width:none;padding:0 12px}}
h1{font:450 clamp(36px,4.4vw,56px)/1.06 var(--head);letter-spacing:-.016em;margin:48px 0 16px;text-wrap:balance}h2{font:450 clamp(24px,2.6vw,32px)/1.15 var(--head);letter-spacing:-.016em;margin:72px 0 20px}
.lede{max-width:640px;color:var(--dim);font-size:18px}
.hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:48px;align-items:center;padding:72px 0 64px}
.hero h1{margin:0 0 20px}.hero .lede{max-width:40ch;margin:0 0 28px}
.hero .getkey{margin:0;gap:10px}.hero .keynote{margin:14px 0 0;color:var(--dim);font-size:13.5px}
.quiet{display:inline-block;padding:13px 20px;border:1px solid var(--line);border-radius:999px;font-weight:500;text-decoration:none}.quiet:hover{border-color:var(--ink)}
.short{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px 24px 18px;box-shadow:0 30px 60px -34px rgba(23,23,21,.4);min-width:0}
.short h2{font-size:19px;margin:0 0 12px}.short ul{list-style:none;margin:0;padding:0}
.short li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;margin:0;padding:11px 0;border-top:1px solid var(--line)}
.short li a{font-weight:600;text-decoration:none}.short li a:hover{text-decoration:underline}
.short li small{grid-column:1/-1;color:var(--dim);font-size:13px}
.short p{margin:12px 0 0;font-size:13.5px;color:var(--dim)}
.proof{display:flex;flex-wrap:wrap;gap:8px 40px;padding:18px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);color:var(--dim)}
.proof b{color:var(--ink);font-size:18px;font-weight:600;margin-right:4px}
.links{display:flex;flex-wrap:wrap;gap:6px 22px;margin:48px 0 0;padding-top:20px;border-top:1px solid var(--line);font-size:15px}.links a{color:var(--ink);text-decoration:underline;text-underline-offset:3px}
.hosts{display:grid;gap:0;border-top:1px solid var(--line)}
.h{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.7fr);gap:6px 32px;padding:24px 0;border-bottom:1px solid var(--line);scroll-margin-top:12px}
.h header{display:flex;flex-direction:column;align-items:flex-start;gap:8px}.h h3{margin:0;font-size:18px;font-weight:450;letter-spacing:-.016em}
.tag{display:inline-block;font:500 11px/1 var(--mono);text-transform:uppercase;padding:5px 9px;border:1px solid var(--line);border-radius:999px;white-space:nowrap}.tag.use{background:var(--green);color:#04130a;border-color:var(--green)}
.h p{margin:0 0 8px}.h .c{color:var(--dim);margin:0}.h .sz{font-family:var(--mono);font-size:12px;color:var(--dim)}
pre{background:#0a0a0e;color:#e8e8e0;padding:16px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 var(--mono)}
ol{padding-left:20px;max-width:820px}li{margin:6px 0}code{font-family:var(--mono);font-size:13px}
.note{color:var(--dim);font-size:13px;margin-top:28px}
.getkey{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:18px 0}.getkey span{color:var(--dim);font-size:14px}
.btn-key{display:inline-block;background:#15803d;color:#fff;font-weight:600;font-size:16px;padding:12px 22px;border:1px solid #15803d;border-radius:999px;text-decoration:none}.btn-key:hover{background:#166534}
@property --next-cta-angle{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes next-cta-spin{to{--next-cta-angle:360deg}}
.next-cta{border:2px solid transparent;background:linear-gradient(#15803d,#15803d) padding-box,conic-gradient(from var(--next-cta-angle),#ef4444,#f59e0b,#eab308,#22c55e,#3b82f6,#8b5cf6,#ef4444) border-box;animation:next-cta-spin 3s linear infinite}.next-cta:hover{background:linear-gradient(#166534,#166534) padding-box,conic-gradient(from var(--next-cta-angle),#ef4444,#f59e0b,#eab308,#22c55e,#3b82f6,#8b5cf6,#ef4444) border-box}
@media (prefers-reduced-motion:reduce){.next-cta{animation:none;--next-cta-angle:135deg}}
@media (max-width:860px){.hero{grid-template-columns:minmax(0,1fr);gap:36px;padding:36px 0 40px}}
@media (max-width:640px){.pad{padding:0 16px}h1{font-size:34px}.lede{font-size:16.5px}.h{grid-template-columns:minmax(0,1fr)}.short{padding:18px 16px}}
`;

// Primary button: GitHub sign-in, then straight to the keys page. /auth/start ignores the utm params.
export const FREE_KEY_HREF = '/auth/start?next=%2Fconsole%3Fsection%3Dkeys&utm_source=host&utm_medium=cta&utm_campaign=free-key';

const DOCKERFILE = `FROM node:20-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 git curl ca-certificates && rm -rf /var/lib/apt/lists/*
USER node
WORKDIR /home/node/app
COPY --chown=node fleetd.mjs .
ENV PORT=7860 HOST=0.0.0.0
EXPOSE 7860
CMD ["node", "fleetd.mjs"]`;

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
  `<div class="top m"><a class="brand" href="/" aria-label="${esc(name)} home"><b>${esc(name)}</b></a>` +
  (sw.length ? `<div class="swp"><span aria-label="Flisk pod products">${sw.map(([href, label, on]) => `<a${on ? ' class="on" aria-current="true"' : ''} href="${esc(href)}"><i></i>${esc(label)}</a>`).join('')}</span></div>` : '') +
  `<nav aria-label="${esc(name)}">${nav.map(([href, label, cls = '']) => `<a${cls ? ` class="${cls}"` : ''} href="${esc(href)}"${href === current ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('')}</nav>` +
  langPill(lang, path) +
  `<span data-flisk-login hidden></span>` +
  `<a class="cta" href="${esc(cta[0])}">${esc(cta[1])} <i aria-hidden="true">→</i></a></div>`;

export const SWITCH = (on) => [['https://fleet.flisk.si', 'fleet', on === 'fleet'], ['https://fleet.flisk.si/podlytics', 'podlytics'], ['/', 'host', on === 'host']];
export const SITE_NAV = [['/rating', 'Rating'], ['/#setup', 'Set up'], ['/docs', 'API'], ['https://inference.flisk.si', 'Inference'], ['https://github.com/flisk-sh/fleet/tree/main/fleetd', 'fleetd']];
// One stylesheet (https://flisk.si/assets/fonts/flisk-sans.css) declares Flisk Sans and JetBrains Mono; the files load from raw.githubusercontent.com.
// ?v=2 is the copy that has the code font; a browser may still hold the ?v=1 copy without it.
export const FLISK_SANS = '<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">';
export const FONTS = FLISK_SANS;
export const FONT_PRECONNECT = '';
const HOST_IMAGE = 'https://raw.githubusercontent.com/flisk-sh/flisk-emoji/main/apps/png/host-512.png';
const THEME_COLOR_META = '<meta name="theme-color" content="#f7f5e4"><meta name="theme-color" content="#f7f5e4" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#121210" media="(prefers-color-scheme: dark)">';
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
// A full page around `body`, with the standard header. Cabinet pages pass noindex.
export const shell = ({ title, description = '', canonical = '', body, extraCss = '', noindex = false, cta = ['/console', 'Console'], path = '' }) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${headMetadata({ title, description, canonical, noindex })}
<link rel="icon" href="${FAVICON_PATH}"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONT_PRECONNECT}${FONTS}<style>${CSS}${extraCss}</style><script defer data-domain="host.flisk.si" src="https://flisk.sh/a.js"></script><script src="https://flisk.si/assets/bar.js" data-product="Host" data-icon="host" data-accent="#16a34a" data-free-key data-key-url="/console?section=keys" data-text="Free places to run your own agent pods." defer></script></head><body><a class="skip" href="#main">Skip to content</a><div class="frame">
${topbar({ name: 'Host', sw: SWITCH('host'), nav: SITE_NAV, cta, path })}<div id="main" tabindex="-1">${body}</div></div></body></html>`;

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

const COPY = { en, zh };
export const LANGS = Object.keys(COPY);
const hreflangLinks = (origin) =>
  `\n<link rel="alternate" hreflang="en" href="${new URL('/', origin).href}">\n<link rel="alternate" hreflang="zh" href="${new URL('/zh/', origin).href}">\n<link rel="alternate" hreflang="x-default" href="${new URL('/', origin).href}">`;

export function hostsPage(origin = 'https://host.flisk.si', lang = 'en') {
  const c = COPY[lang] || COPY.en;
  const isZh = c === COPY.zh;
  const rows = HOSTS.map((h) => {
    const x = isZh ? ZH_HOSTS[h.id] || h : h;
    const label = isZh ? ZH_LABEL[h.status] : LABEL[h.status];
    return `<article class="h" id="${esc(h.id)}"><header><h3><a href="${esc(h.url)}" rel="noopener">${esc(h.name)}</a></h3><span class="tag ${esc(h.status)}">${esc(label)}</span></header>
<div class="sz">${esc(x.size)}${h.card === true ? c.card : h.card === false ? c.noCard : ''}</div>
<p>${esc(x.why)}</p><p class="c"><b>${c.catchLabel}</b> ${esc(x.catch)}</p></article>`;
  }).join('\n');
  const nav = [['/rating', c.nav[0]], [`${c.path}#setup`, c.nav[1]], ['/docs', c.nav[2]], ['https://inference.flisk.si', 'Inference'], ['https://github.com/flisk-sh/fleet/tree/main/fleetd', 'fleetd']];
  const fleetRepo = 'https://github.com/flisk-sh/fleet/tree/main/fleetd';
  const li = (a) => a.map((t) => `<li>${t}</li>`).join('\n');
  // The short list is the list itself, cut to what most people want first: free to start with no card.
  const noCard = HOSTS.filter((h) => h.card === false && h.status !== 'paid');
  const short = noCard.slice(0, 4).map((h) => {
    const x = isZh ? ZH_HOSTS[h.id] || h : h;
    return `<li><a href="#${esc(h.id)}">${esc(h.name)}</a><span class="tag ${esc(h.status)}">${esc(isZh ? ZH_LABEL[h.status] : LABEL[h.status])}</span><small>${esc(x.size)}</small></li>`;
  }).join('');
  return `<!doctype html><html lang="${c.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${headMetadata({ title: c.title, description: c.description, canonical: new URL(c.path, origin).href, alternates: hreflangLinks(origin) })}
<link rel="icon" href="${FAVICON_PATH}"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONT_PRECONNECT}${FONTS}
<style>${CSS}</style><script defer data-domain="host.flisk.si" src="https://flisk.sh/a.js"></script><script src="https://flisk.si/assets/bar.js" data-product="Host" data-icon="host" data-accent="#16a34a" data-free-key data-key-url="/console?section=keys" data-text="Free places to run your own agent pods." defer></script></head><body><a class="skip" href="#main">Skip to content</a><div class="frame">
${topbar({ name: 'Host', sw: SWITCH('host'), nav, cta: ['/console', c.cta], lang: isZh ? 'zh' : 'en', path: c.path })}<main class="pad" id="main" tabindex="-1">
<section class="hero"><div>
<h1>${c.h1}</h1>
<p class="lede">${c.lede}</p>
<p class="getkey"><a class="btn-key next-cta" data-next-cta href="${FREE_KEY_HREF}">${c.key}</a><a class="quiet" href="#where">${c.seeAll}</a></p>
<p class="keynote">${c.keyNote}</p>
</div>
<div class="short"><h2>${c.shortTitle}</h2><ul>${short}</ul><p>${c.shortNote}</p></div>
</section>
<div class="proof"><span><b>${HOSTS.length}</b> ${c.factAll}</span><span><b>${noCard.length}</b> ${c.factNoCard}</span><span>${c.factChecked.replace('{checked}', esc(CHECKED))}</span></div>
<h2 id="where">${c.where}</h2>
<div class="hosts">${rows}</div>
<p class="note">${c.note1.replace('{rating}', `<a href="/rating">${c.ratingLink}</a>`)}</p><p class="note">${c.note2.replace('{checked}', esc(CHECKED))}</p>
<h2 id="setup">${c.setup}</h2>
<ol>${li(c.steps.map((t) => t.replace('{repo}', fleetRepo).replace('{dockerfile}', esc(DOCKERFILE))))}</ol>
<h2 id="bench">${c.bench}</h2>
<p class="note">${c.benchNote}</p>
<ol>${li(c.benchSteps)}</ol>
<p class="note">${c.benchEnd}</p>
<div class="links"><a href="#setup">${c.links[0]}</a><a href="${fleetRepo}">${c.links[1]}</a><a href="https://fleet.flisk.si">${c.links[2]}</a><a href="https://inference.flisk.si">${c.links[3]}</a></div>
</main></div></body></html>`;
}
