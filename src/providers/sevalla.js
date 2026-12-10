// Sevalla (sevalla.com, by Kinsta) application from a Docker image. API: https://api.sevalla.com/v3 (docs: https://api-docs.sevalla.com,
// spec: https://api.sevalla.com/v3/openapi.json). Not tested on a real account (Sevalla asks for a card): written from the spec on 2026-12-11.
// The image listens on $PORT, which Sevalla sets (8080 by default), so host does not set PORT itself.
import { call, FLEETD_IMAGE } from './http.js';

const API = 'https://api.sevalla.com/v3';
const auth = (key) => ({ authorization: `Bearer ${key}` });
const appUrl = (id) => `${API}/applications/${encodeURIComponent(id)}`;
const list = (x) => (Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : []);

// Frankfurt, like the other connectors. Any cluster will do if that one is gone.
export const LOCATION = 'eu-frankfurt-1';
// S1 (0.5 CPU, 1 GB, $10 a month). The default H1 has 0.3 GB, under what fleetd likes.
export const SIZE = 'S1';

async function removeApp(key, id, { fetchImpl = fetch } = {}) {
  await call(fetchImpl, appUrl(id), { method: 'DELETE', headers: auth(key) });
}

export default {
  label: 'Sevalla',
  untested: true,
  async create(key, { name, token }, { fetchImpl = fetch } = {}) {
    const clusters = list(await call(fetchImpl, `${API}/resources/clusters`, { headers: auth(key) }));
    const cluster = clusters.find((c) => c.location === LOCATION) || clusters[0];
    if (!cluster?.id) throw new Error('Sevalla returned no cluster for this key');
    const app = await call(fetchImpl, `${API}/applications`, {
      method: 'POST',
      headers: auth(key),
      body: { display_name: name, cluster_id: cluster.id, source: 'dockerImage', docker_image: FLEETD_IMAGE },
    });
    const appId = app?.id;
    if (!appId) throw new Error('Sevalla returned no application id');
    try {
      for (const [k, value, secret] of [['FLEETD_TOKEN', token, true], ['HOST', '0.0.0.0', false]]) {
        await call(fetchImpl, `${appUrl(appId)}/env-vars`, {
          method: 'POST',
          headers: auth(key),
          body: { key: k, value, is_runtime: true, is_buildtime: false, is_secret: secret },
        });
      }
      const web = list(await call(fetchImpl, `${appUrl(appId)}/processes`, { headers: auth(key) })).find((p) => p.type === 'web');
      const size = list(await call(fetchImpl, `${API}/resources/process-resource-types`, { headers: auth(key) })).find((t) => t.name === SIZE);
      if (web?.id && size?.id) {
        await call(fetchImpl, `${appUrl(appId)}/processes/${encodeURIComponent(web.id)}`, {
          method: 'PATCH',
          headers: auth(key),
          body: { resource_type_id: size.id },
        });
      }
      await call(fetchImpl, `${appUrl(appId)}/deployments`, { method: 'POST', headers: auth(key), body: {} });
      const domains = list(await call(fetchImpl, `${appUrl(appId)}/domains`, { headers: auth(key) }));
      const domain = (domains.find((d) => d.type === 'SYSTEM') || domains[0])?.name;
      if (!domain) throw new Error('Sevalla returned no public domain yet');
      return { id: appId, url: `https://${domain}` };
    } catch (err) {
      await removeApp(key, appId, { fetchImpl }).catch(() => {});
      throw err;
    }
  },
  remove: removeApp,
};
