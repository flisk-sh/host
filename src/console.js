// The cabinet at /console: connect hosting providers with your own keys, start pod hosts, make host keys. Same layout idea as fleet's cabinet.
import { esc, shell } from './page.js';
import { HOSTS, LABEL } from './hosts.js';
import { PROVIDERS } from './providers/index.js';

const SECTIONS = [
  ['overview', 'Overview', 'host'],
  ['hosts', 'Hosts', 'fleet'],
  ['keys', 'API keys', 'login'],
  ['docs', 'Docs', 'doc'],
];

const CSS = `
.cab{display:grid;grid-template-columns:200px minmax(0,1fr);min-height:70vh}
.cab aside{border-right:1px solid var(--line);padding:18px 0;display:flex;flex-direction:column}
.cab aside a{display:block;padding:10px 20px;text-decoration:none;font:500 15px/1.2 var(--sans);border-radius:9px;margin:0 12px 2px 0}
.cab aside a:hover{background:var(--card)}.cab aside a.on{background:var(--ink);color:var(--paper)}
.cab aside form{margin-top:auto;padding:16px 20px 0}.cab aside form .btn{display:inline-block;padding:11px 16px;margin:0 6px 6px 0}.cab aside form .btn:hover{background:var(--card)}.who{font:12px var(--mono);color:var(--dim);margin-bottom:8px;display:block}
/* The Flisk side menu (flisk.si/assets/side.js) says this while it stands beside the page: then it has these rows, and the column here goes. */
[data-flisk-side=column] .cab{grid-template-columns:minmax(0,1fr)}[data-flisk-side=column] .cab aside{display:none}
.cab main{padding:24px 28px 56px;min-width:0}.cab h1{margin:0 0 6px;font:450 34px/1.05 var(--head);letter-spacing:-.016em}.cab h2{font-size:20px;margin:30px 0 10px}
.note{color:var(--dim);font-size:13px}.msg{padding:10px 14px;border-radius:12px;border:1px solid var(--green);margin:14px 0;background:var(--card)}.msg.err{border-color:var(--red);color:var(--red)}
.btn{font:500 15px/1.2 var(--sans);padding:11px 16px;border:1px solid var(--ink);border-radius:9px;background:var(--ink);color:var(--paper);cursor:pointer}
.btn.g{background:var(--acc);border-color:var(--acc);color:var(--paper)}.btn.o{background:transparent;border-color:var(--line);color:var(--ink)}
input[type=text],input[type=password],select{border-radius:9px;font:14px var(--mono);padding:10px 12px;border:1px solid var(--line);background:var(--card);color:var(--ink);min-width:0;max-width:100%}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{font:500 11px var(--mono);text-transform:uppercase;color:var(--dim)}
td code,.cred{font:13px var(--mono);word-break:break-all}.cred{display:block;background:#0a0a0e;color:#e8e8e0;padding:10px 12px;margin:6px 0}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:0;border:1px solid var(--line);border-radius:14px;overflow:hidden}.pc{padding:14px;border:0;border-right:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--card)}
.pc h3{margin:0 0 6px;font-size:17px}.pc .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.pc form{margin:0}
.picker{display:grid;gap:0;border:1px solid var(--line);border-radius:14px;overflow:hidden}.pk{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-bottom:1px solid var(--line);background:var(--card);cursor:pointer}.pk:last-child{border-bottom:0}.pk.sel{outline:2px solid var(--acc);outline-offset:-2px}.pk.off{opacity:.7;cursor:default}.pk input{margin-top:4px}.pk span{min-width:0}
.stats{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--card);margin:16px 0}.stats div{padding:14px;border-right:1px solid var(--line)}.stats div:last-child{border:0}.stats b{display:block;font:600 30px var(--head)}
@media (max-width:760px){.cab{grid-template-columns:1fr}.cab aside{flex-direction:row;flex-wrap:wrap;border-right:0;border-bottom:1px solid var(--line);padding:0}.cab aside a{padding:12px 14px}.cab aside form{display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:100%;margin:0;padding:10px 14px}.cab aside form .who{margin:0 auto 0 0}.cab main{padding:18px 16px 40px}.stats{grid-template-columns:1fr}.stats div{border-right:0;border-bottom:1px solid var(--line)}}
`;

const when = (iso) => (iso ? new Date(iso).toISOString().slice(0, 16).replace('T', ' ') : '');

// The provider picker: every provider as a choice with its catch, the default marked, not-connected ones pointing to Connect.
function pickerHtml({ connections, defaultProvider, canConnect }) {
  const info = Object.fromEntries(HOSTS.map((h) => [h.id, h]));
  const usable = (id) => PROVIDERS[id].demo || connections[id];
  const cards = Object.entries(PROVIDERS)
    .filter(([id]) => usable(id))
    .map(([id, p]) => {
      const h = info[id];
      const ok = usable(id);
      const catchText = h ? h.catch : 'A pretend host that needs no account. The address does not exist.';
      const state = ok ? (p.demo ? 'No account needed' : `Connected · key ending ${esc(connections[id].hint)}`) : 'Not connected';
      return `<label class="pk${defaultProvider === id ? ' sel' : ''}${ok ? '' : ' off'}"><input type="radio" name="provider" value="${id}"${ok ? '' : ' disabled'}${defaultProvider === id ? ' checked' : ''} required><span><b>${esc(p.label)}</b>${defaultProvider === id ? ' <span class="tag use">Your default</span>' : ''}${p.untested ? ' <span class="tag unchecked" title="The provider itself is fine. Host&#39;s connector for it has not started a pod host on a real account yet.">connector not run yet</span>' : ''}<br><span class="note">${state}.</span><br><span class="note">${esc(catchText)}</span></span></label>`;
    })
    .join('');
  return cards;
}

function hostsSection({ hosts, connections, defaultProvider, canConnect, notice, error, fresh }) {
  const live = hosts.filter((h) => !h.removed);
  const defLabel = defaultProvider && PROVIDERS[defaultProvider] && (PROVIDERS[defaultProvider].demo || connections[defaultProvider]) ? PROVIDERS[defaultProvider].label : null;
  const form = `<form method="post" action="/console/hosts" id="picker"><div class="picker" role="radiogroup" aria-label="Hosting provider">${pickerHtml({ connections, defaultProvider, canConnect })}</div>
<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px"><button class="btn g" type="submit">Start a pod host</button><button class="btn o" type="submit" formaction="/console/default">Set as default</button></div></form>`;
  const rows = live
    .map(
      (h) => `<tr><td><code>${esc(h.id)}</code></td><td>${esc(h.provider)}</td><td><code>${esc(h.url)}</code></td><td>${esc(when(h.created))}</td><td><form method="post" action="/console/hosts/${encodeURIComponent(h.id)}/stop"><button class="btn o" type="submit">Stop</button></form></td></tr>`,
    )
    .join('');
  return `<h1>Hosts</h1><p class="note">A host is a small server (<code>fleetd</code>) that runs your agents' pods. Pick where it runs, then paste its address into fleet.</p>
<p>Your pods run on: <b id="host-now">${defLabel ? esc(defLabel) : 'not chosen yet'}</b></p>
${notice ? `<div class="msg">${esc(notice)}</div>` : ''}${error ? `<div class="msg err">${esc(error)}</div>` : ''}
${fresh ? `<div class="msg"><b>Host started.</b> In fleet, connect the provider <b>Fleet pod</b> with:<code class="cred">${esc(fresh.credential)}</code><span class="note">${fresh.provider === 'demo' ? 'This is a pretend host: the address does not exist.' : 'Keep it private: the part before @ is the host&#39;s password.'}</span></div>` : ''}
${form}
${connectSection({ connections, canConnect })}
<h2>Your hosts</h2>${live.length ? `<table><thead><tr><th>Id</th><th>Provider</th><th>Address</th><th>Started</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="note">None yet. Start the Demo host to see the flow with no account.</p>'}`;
}

function connectSection({ connections, canConnect }) {
  const cards = HOSTS.map((h) => {
    const a = PROVIDERS[h.id];
    const conn = connections[h.id];
    if (conn) return `<div class="pc" id="${h.id}"><h3>${esc(h.name)}</h3><div class="row"><span class="note">Connected · key ending ${esc(conn.hint)}. Choose it above.</span><form method="post" action="/console/providers/${h.id}/disconnect"><button class="btn o" type="submit">Disconnect</button></form></div></div>`;
    const connect = !a
      ? '<p class="note">No connector yet. <a href="https://github.com/flisk-sh/host/issues">Ask for one</a>.</p>'
      : conn
        ? `<div class="row"><span class="note">Connected · key ending ${esc(conn.hint)}</span><form method="post" action="/console/providers/${h.id}/disconnect"><button class="btn o" type="submit">Disconnect</button></form></div>`
        : canConnect
          ? `<form method="post" action="/console/providers/${h.id}/connect" class="row"><input type="password" name="key" placeholder="Your ${esc(h.name)} API key" autocomplete="off" required><button class="btn g" type="submit">Connect</button></form>`
          : '<p class="note">Connecting is not set up on this copy.</p>';
    return `<div class="pc" id="${h.id}"><h3>${esc(h.name)} <span class="tag ${esc(h.status)}">${esc(LABEL[h.status])}</span></h3><p class="note">${esc(h.catch)}</p>${a?.untested ? '<p class="note"><b>Not run on a real account yet.</b> Built from the provider&#39;s public docs.</p>' : ''}${connect}</div>`;
  }).join('');
  return `<h2 id="connect">Connect a provider</h2><p class="note">Connect your own account at a hosting provider with an API key. Host keeps it encrypted and never sends it anywhere except that provider. Once connected, it appears in the list above.</p><div class="cards">${cards}</div>`;
}

function keysSection({ keys, newKey, error }) {
  return `<h1>API keys</h1><p class="note">A host key lets your agent or script start and stop hosts through the API. Up to 10.</p>${error ? `<div class="msg err">${esc(error)}</div>` : ''}
${newKey ? `<div class="msg"><b>Copy it now, it is shown once.</b><code class="cred">${esc(newKey)}</code></div>` : ''}
<form method="post" action="/console/keys" style="display:flex;gap:10px;flex-wrap:wrap"><input type="text" name="name" placeholder="Name, e.g. laptop" maxlength="40" autofocus><button class="btn g" type="submit">Create key</button></form>
<h2>Your keys</h2>${keys.length ? `<table><thead><tr><th>Name</th><th>Key</th><th>Created</th><th></th></tr></thead><tbody>${keys.map((k) => `<tr><td>${esc(k.name)}</td><td><code>${esc(k.hint)}</code></td><td>${esc(when(k.created))}</td><td><form method="post" action="/console/keys/${esc(k.id)}/revoke"><button class="btn o" type="submit">Revoke</button></form></td></tr>`).join('')}</tbody></table>` : '<p class="note">No keys yet.</p>'}`;
}

function docsSection(origin) {
  return `<h1>Docs</h1><p class="note">Every call needs <code>Authorization: Bearer host_...</code>.</p>
<h2>Start a host</h2><pre>curl -X POST ${esc(origin)}/v1/hosts -H "Authorization: Bearer host_..." -H "content-type: application/json" -d '{"provider":"demo"}'</pre><p class="note">Answers 201 with <code>id</code>, <code>url</code>, <code>token</code> and <code>credential</code> (<code>token@url</code>): paste that into fleet's Fleet pod provider.</p>
<h2>List, read, stop</h2><pre>GET    ${esc(origin)}/v1/hosts
GET    ${esc(origin)}/v1/hosts/:id
DELETE ${esc(origin)}/v1/hosts/:id
GET    ${esc(origin)}/v1/providers</pre>
<p class="note">Providers are the ones you connected on the Providers page, plus <code>demo</code>. Host stops a host at its provider on DELETE.</p>
<p class="note">For tools and AI agents: <a href="/openapi.json">openapi.json</a> describes every call.</p>`;
}

// Nothing made yet: three steps with a button each, not an overview of zeros.
function startSection() {
  const step = (n, title, inner) => `<div class="pc"><h3>${n}. ${title}</h3>${inner}</div>`;
  return `<h1>Start your first host</h1><p class="note">A host is a small server that runs your agent’s pods. Try the pretend one first: no account, no card.</p>
<div class="cards" style="grid-template-columns:1fr;max-width:640px">${step(1, 'Try it now', '<p class="note">See what you get from a started host, in one press.</p><form method="post" action="/console/hosts" class="row"><input type="hidden" name="provider" value="demo"><button class="btn g" type="submit">Start the demo host</button></form>')}${step(2, 'Use a real one', '<p class="note">Connect your own account at a hosting provider. Each card says its catch first.</p><div class="row"><a class="btn o" href="/console?section=hosts#connect">Connect a provider</a></div>')}${step(3, 'Give your agent the key', '<p class="note">With a key it starts and stops hosts by itself.</p><form method="post" action="/console/keys" class="row"><input type="hidden" name="name" value="agent"><button class="btn o" type="submit">Make a key for my agent</button></form>')}</div>`;
}

const isNewcomer = ({ hosts, keys, connections }) => !hosts.length && !keys.length && !Object.keys(connections).length;

function overviewSection({ hosts, keys, connections }) {
  if (isNewcomer({ hosts, keys, connections })) return startSection();
  const live = hosts.filter((h) => !h.removed).length;
  return `<h1>Overview</h1><div class="stats"><div><b>${live}</b>hosts running</div><div><b>${Object.keys(connections).length}</b>providers connected</div><div><b>${keys.length}</b>API keys</div></div>
<h2>How it works</h2><ol><li>Connect a hosting provider on <a href="/console?section=hosts#connect">Hosts</a> with your own key. Every free host we found needs a card or has a catch, so read each card first.</li><li>Start a host on <a href="/console?section=hosts">Hosts</a>, or with one API call.</li><li>Paste the <code>token@address</code> into fleet's <b>Fleet pod</b> provider. Fleet then starts pods there, for free, for trusted code.</li></ol>
<p class="note">No money moves through Flisk: you pay each provider directly on your own account.</p>`;
}

const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

// What the Flisk side menu shows: the four pages, and what is true of them now. A row without an answer has none to give.
export function sideMenu({ sec, hosts, keys, connections }) {
  const live = hosts.filter((h) => !h.removed).length;
  const connected = Object.keys(connections).length;
  const signals = {
    overview: connected ? { signal: many(connected, 'provider') } : {},
    hosts: live ? { signal: `${live} running`, tone: 'good' } : { signal: 'None yet' },
    keys: keys.length ? { signal: String(keys.length) } : {},
  };
  return { rows: SECTIONS.map(([id, label, picture]) => ({ label, picture, href: `/console?section=${id}`, current: id === sec, ...signals[id] })) };
}
// A name in it cannot close the script tag.
const inScript = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

export function cabinetPage({ origin, login, section = 'overview', hosts = [], keys = [], connections = {}, defaultProvider = null, canConnect = false, notice, error, newKey, fresh }) {
  const sec = section === 'providers' ? 'hosts' : SECTIONS.some(([id]) => id === section) ? section : 'overview';
  const body = { overview: overviewSection, hosts: hostsSection, keys: keysSection, docs: () => docsSection(origin) }[sec]({ hosts, keys, connections, defaultProvider, canConnect, notice, error, newKey, fresh });
  const nav = SECTIONS.map(([id, label]) => `<a href="/console?section=${id}"${id === sec ? ' class="on" aria-current="page"' : ''}>${label}</a>`).join('');
  return shell({
    path: `/console?section=${sec}`,
    title: `${SECTIONS.find(([id]) => id === sec)[1]} · host`,
    noindex: true,
    extraCss: CSS,
    cta: ['/console?section=hosts', 'New host'],
    body: `<script>window.fliskMenu=${inScript(sideMenu({ sec, hosts, keys, connections }))}</script><div class="cab"><aside>${nav}<form method="post" action="/auth/signout"><span class="who">@${esc(login)}</span><a class="btn o" href="/auth/start?switch=1&amp;next=/console">Switch account</a><button class="btn o" type="submit">Sign out</button></form></aside><main>${body}</main></div>`,
  });
}

// The same docs at /docs for signed-out visitors: the nav's API link must not send them to GitHub sign-in.
export const docsPage = (origin) => shell({ path: '/developers', canonical: `${origin}/developers`, title: 'Host API docs', description: 'Start, list and stop pod hosts with one API call.', body: `<main class="pad">${docsSection(origin)}<p class="note">Make a key on <a href="/console?section=keys">API keys</a> (GitHub sign-in).</p></main>` });
export const messagePage = (title, text) => shell({ title, noindex: true, body: `<main class="pad"><h1 style="font:450 34px var(--head);letter-spacing:-.016em;margin:40px 0 10px">${esc(title)}</h1><p>${esc(text)}</p><p><a href="/">Back to host</a></p></main>` });
