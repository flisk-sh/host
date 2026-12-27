import { FAVICON_PATH } from './favicon.js';
import { HOSTS, CHECKED } from './hosts.js';
import { ZH_HOSTS } from './zh.js';
import { PROVIDERS } from './providers/index.js';
import { FLEETD_IMAGE } from './providers/http.js';
import { PER_MINUTE } from './limit.js';
import { HOME_CSS } from './home-css.js';
import { CSS, FLISK_SCRIPTS, FONTS, FREE_KEY_HREF, SWITCH, esc, headMetadata, topbar } from './page.js';
import en from './copy/en.json' with { type: 'json' };
import zh from './copy/zh.json' with { type: 'json' };

const COPY = { en, zh };
const FLEETD_REPO = 'https://github.com/flisk-sh/fleet/tree/main/fleetd';

// The order of the groups on the page, best first, and the colour of each. A group holds the hosts with that status.
export const GROUPS = [['use', '#2f9e78'], ['limited', '#d98a2b'], ['unchecked', '#8b62e8'], ['card', '#d6528f'], ['paid', '#7c8079']];
const inGroup = (status) => HOSTS.filter((h) => h.status === status);

// Vendor marks in public/assets/logos. A host that has none here shows its first two letters.
export const LOGOS = { e2b: 'e2b.png', daytona: 'daytona.png', huggingface: 'huggingface.svg', railway: 'railway.svg', deno: 'deno.svg', vercel: 'vercel.svg', render: 'render.svg', koyeb: 'koyeb.svg', fly: 'fly.svg', cloudflare: 'cloudflare.svg' };
const mark = (h) => `<span class="logo" aria-hidden="true">${LOGOS[h.id] ? `<img src="/assets/logos/${LOGOS[h.id]}" alt="" width="24" height="24" loading="lazy">` : esc(h.name.slice(0, 2))}</span>`;

// Memory of the free machine in MB, for the chart. `label` is quoted from the host's `size` in hosts.json (test/home.test.js checks it).
export const MEMORY = [
  ['oracle', 24576, '24 GB'], ['e2b', 8192, '8 GB'], ['altare', 4096, '4 GB'], ['gratisvps', 2048, '2 GB'],
  ['railway', 512, '0.5 GB'], ['render', 512, '512 MB'], ['back4app', 256, '256 MB'], ['vpsfree', 192, '192 MB'],
];
const height = (mb) => `${((Math.log2(mb / 128) / 8) * 100).toFixed(1)}%`; // 128 MB is the floor, 32 GB the top

const DOCKERFILE = `FROM node:20-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 git curl ca-certificates && rm -rf /var/lib/apt/lists/*
USER node
WORKDIR /home/node/app
COPY --chown=node fleetd.mjs .
ENV PORT=7860 HOST=0.0.0.0
EXPOSE 7860
CMD ["node", "fleetd.mjs"]`;

const codes = (origin) => [
  `FLEETD_TOKEN=$(openssl rand -hex 16)

docker run -d -p 7860:7860 \\
  -e FLEETD_TOKEN="$FLEETD_TOKEN" -e HOST=0.0.0.0 -e PORT=7860 \\
  ${FLEETD_IMAGE}

echo "$FLEETD_TOKEN@https://your-host-address"`,
  DOCKERFILE,
  `curl https://your-host-address/health

{"ok":true}`,
  `curl -X POST ${origin}/v1/hosts \\
  -H "Authorization: Bearer host_..." \\
  -H "content-type: application/json" \\
  -d '{"provider":"railway"}'`,
];

// The first sentence stays in view in the list; the rest opens with the entry.
export const firstSentence = (text) => {
  const m = /^.+?(?:。|\.(?=\s+[A-Z0-9])|\.$)/.exec(text);
  return m ? [m[0], text.slice(m[0].length).trim()] : [text, ''];
};

const hreflangLinks = (origin) =>
  `\n<link rel="alternate" hreflang="en" href="${new URL('/', origin).href}">\n<link rel="alternate" hreflang="zh" href="${new URL('/zh/', origin).href}">\n<link rel="alternate" hreflang="x-default" href="${new URL('/', origin).href}">`;

export function hostsPage(origin = 'https://host.flisk.si', lang = 'en') {
  const c = COPY[lang] || en;
  const isZh = c === zh;
  const text = (h) => (isZh && ZH_HOSTS[h.id]) || h;
  const byId = Object.fromEntries(HOSTS.map((h) => [h.id, h]));
  const noCard = HOSTS.filter((h) => h.card === false && h.status !== 'paid');
  const connectors = Object.values(PROVIDERS).filter((p) => !p.demo);
  const nav = [['/rating', c.nav[0]], [`${c.path}#setup`, c.nav[1]], ['/docs', c.nav[2]], ['https://inference.flisk.si', 'Inference'], [FLEETD_REPO, 'fleetd']];
  const icon = (size) => `<img src="${FAVICON_PATH}" alt="" width="${size}" height="${size}">`;

  // A group with one or two hosts shows them once; a longer one drifts, so the row is drawn twice for a loop with no seam.
  const drift = (list) => {
    const row = list.map(mark).join('');
    return list.length < 4 ? `<span class="drift"><span>${row}</span></span>` : `<span class="drift go"><span style="--t:${list.length * 4.2}s">${row}${row}</span></span>`;
  };
  const kinds = GROUPS.map(([s, color]) => `<li><button class="kind" type="button" data-group="${s}" style="--c:${color}"><span class="led"></span><span class="nm"><b>${esc(c.groups[s][0])}</b><small>${inGroup(s).length}/${HOSTS.length}</small></span>${drift(inGroup(s))}</button></li>`).join('');
  const places = GROUPS.map(([s, color]) => ({ color, hosts: inGroup(s).map((h) => [h.name, text(h).size]) }));

  const entry = (h) => {
    const x = text(h);
    const [first, rest] = firstSentence(x.catch);
    return `<article class="h" id="${esc(h.id)}"><details><summary>${mark(h)}<div><h3>${esc(h.name)}</h3><span class="sz">${esc(x.size)} · ${h.card ? c.card : h.status === 'paid' ? c.noCard : `<b>${c.noCard}</b>`}</span></div><div class="short"><b>${c.catchLabel}</b> ${esc(first)}</div><i aria-hidden="true"></i></summary>
<div class="more"><p>${esc(x.why)}</p>${rest ? `<p><b>${c.catchLabel}</b> ${esc(rest)}</p>` : ''}<a href="${esc(h.url)}" rel="noopener">${c.vendor}: ${esc(h.name)} →</a></div></details></article>`;
  };
  const groups = GROUPS.map(([s, color]) => `<div style="--c:${color}"><div><h3><span class="led"></span>${esc(c.groups[s][0])}</h3><p class="cap">${esc(c.groups[s][1])}</p></div><div>${inGroup(s).map(entry).join('\n')}</div></div>`).join('\n');

  const li = (a) => a.map((t) => `<li><div>${t}</div></li>`).join('\n');
  const catalog = new URL('/v1/hosts-catalog', origin).href;
  const primary = (extra) => `<a class="btn-key${extra}" href="${FREE_KEY_HREF}">${c.key}</a>`;

  return `<!doctype html><html lang="${c.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${headMetadata({ title: c.title, description: c.description, canonical: new URL(c.path, origin).href, alternates: hreflangLinks(origin) })}
<link rel="icon" href="${FAVICON_PATH}"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONTS}
<style>${CSS}${HOME_CSS}</style><script>document.documentElement.classList.add('js')</script>${FLISK_SCRIPTS}<script src="/assets/home.js" defer></script></head><body><a class="skip" href="#main">Skip to content</a>
${topbar({ name: 'Host', sw: SWITCH('host'), nav, cta: ['/console', c.cta], lang: isZh ? 'zh' : 'en', path: c.path })}<main id="main" tabindex="-1">
<section class="hero"><div class="wrap"><div class="stage" id="stage"><svg class="wires" aria-hidden="true"></svg>
<div class="copy"><h1>${c.h1}</h1>
<p class="lede">${c.lede}</p>
<p class="acts"><a class="btn-key next-cta" data-next-cta href="${FREE_KEY_HREF}">${c.key}</a><a class="quiet" href="#where">${c.seeAll}</a></p>
<p class="keynote">${c.keyNote}</p></div>
<div class="flow"><div class="node"><span class="ball" id="agent"><svg width="40" height="40" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="24" height="17" rx="6"/><path d="M17 11V6M13 18v3M21 18v3"/><circle cx="17" cy="4.6" r="1.4"/></svg></span><b>${c.flow.agent}</b><span class="cap">${c.flow.agentCap}</span></div><span class="need" id="need"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="1.8" y="2.8" width="12.4" height="8.4" rx="1.4"/><path d="M5.5 13.8h5"/></svg>${c.flow.need}</span><div class="tile" id="tile">${icon(200)}<canvas role="img" aria-label="${esc(c.flow.tile)}"></canvas></div></div>
<p class="say" id="say"><b>${esc(byId.e2b.name)}:</b> ${esc(text(byId.e2b).size)}</p>
<ul class="kinds" id="kinds">${kinds}</ul></div></div></section>

<section class="alt"><div class="wrap"><h2 id="where">${c.where.replace('{n}', HOSTS.length)}</h2>
<div class="dir">${groups}</div>
<p class="note">${c.note1.replace('{rating}', `<a href="/rating">${c.ratingLink}</a>`)}</p><p class="note">${c.note2.replace('{checked}', esc(CHECKED))}</p></div></section>

<section><div class="wrap"><h2>${c.duo.title}</h2>
<div class="duo"><div><h3>${c.duo.left}</h3><ul class="box">${c.duo.rows.map(([id, offer]) => `<li>${mark(byId[id])}${esc(byId[id].name)}<span>${esc(offer)}</span></li>`).join('')}</ul></div><span class="arrow" aria-hidden="true">→</span><div><h3>${c.duo.right}</h3><div class="paper"><p class="cap">host.flisk.si</p>${c.duo.rows.map(([id, , real], i) => `<div class="r" style="--i:${i}">${esc(byId[id].name)}<span>${esc(real)}</span></div>`).join('')}<div class="sum"><span class="cap">${c.duo.sum}</span><b>${HOSTS.filter((h) => h.catch).length}/${HOSTS.length}</b></div></div></div></div>
<div class="open"><h3>${c.duo.open}</h3><div class="term"><i>$</i> curl <a href="/v1/hosts-catalog">${esc(catalog)}</a><u></u></div><p class="note">${c.duo.openNote}</p></div></div></section>

<section class="alt"><div class="wrap"><div class="size"><h2>${c.size.title}</h2><p class="aside">${c.size.aside}</p></div>
<div class="chart" id="chart">${[[256, '256 MB'], [1024, '1 GB'], [4096, '4 GB'], [16384, '16 GB']].map(([mb, n]) => `<hr aria-hidden="true" data-n="${n}" style="--y:${height(mb)}">`).join('')}${MEMORY.map(([id, mb, label], i) => `<div class="col${mb >= 1024 ? ' ok' : ''}${i ? '' : ' first'}" style="--h:${height(mb)};--i:${i}"><i></i><b>${label}</b><p>${esc(byId[id].name.split(' ')[0])}<span>${byId[id].card ? c.card : c.noCard}</span></p></div>`).join('')}</div>
<div class="proof"><span><b>${HOSTS.length}</b> ${c.factAll}</span><span><b>${noCard.length}</b> ${c.factNoCard}</span><span>${c.factChecked.replace('{checked}', esc(CHECKED))}</span></div>
<p class="note">${c.size.note}</p></div></section>

<section><div class="wrap"><h2 id="setup">${c.setup}</h2>
<div class="trio"><ol class="cells" style="--n:4">${li(c.steps.map((t) => t.replace('{repo}', FLEETD_REPO)))}</ol>
<div class="dark" id="codes">${codes(origin.replace(/\/$/, '')).map((code, i) => `<h3>${c.tabs[i]}</h3><pre tabindex="0">${esc(code)}</pre>`).join('')}</div></div><p class="note">${c.setupNote}</p></div></section>

<section class="alt"><div class="wrap"><h2>${c.start.title}</h2>
<div class="trio"><div class="cells" style="--n:3"><div><h3>${c.start.connectors.replace('{n}', connectors.length)}</h3><ul class="box">${connectors.map((p) => `<li>${esc(p.label)}${p.untested ? `<span>${c.start.notRun}</span>` : ''}</li>`).join('')}</ul><p class="note">${c.start.connNote}</p></div>
<div><h3>${c.start.keys}</h3><ul class="box">${c.start.keyRows.map(([k, v]) => `<li>${k}<span>${v}</span></li>`).join('')}</ul><p class="note">${c.start.keyNote}</p></div>
<div><h3>${c.start.back}</h3><p class="out"><i>token</i>@https://<i>address</i></p><p class="note">${c.start.backNote}</p><ul class="box"><li>${c.start.limit[0]}<span>${c.start.limit[1].replace('{n}', PER_MINUTE)}</span></li></ul></div></div></div></div></section>

<section><div class="wrap"><h2 id="bench">${c.bench}</h2>
<div class="trio"><ol class="cells" style="--n:3">${li(c.benchSteps)}</ol></div>
<p class="note">${c.benchNote}</p><p class="note">${c.benchEnd}</p></div></section>

<section class="end"><div class="wrap"><div><h2>${c.end}</h2><p class="acts">${primary('')}<a class="quiet" href="${FLEETD_REPO}">${c.links[1]}</a></p><p class="note">${c.safe}</p>
<div class="links"><a href="#setup">${c.links[0]}</a><a href="https://fleet.flisk.si">${c.links[2]}</a><a href="https://inference.flisk.si">${c.links[3]}</a></div></div><div class="badge" aria-hidden="true">${icon(112)}</div></div></section>
</main><script type="application/json" id="places">${JSON.stringify(places).replace(/</g, '\\u003c')}</script></body></html>`;
}
