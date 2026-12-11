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
// create() runs inside one Worker request, so the wait for the first deployment is bounded: at most WAIT_MS in total,
// one status check every POLL_MS (24 checks, well under the Worker subrequest limit).
export const WAIT_MS = 120_000;
export const POLL_MS = 5_000;
// Deployment statuses from the v3 spec: waiting and inProgress are still running, success is the only good end.
const DEPLOY_FAILED = new Set(['failed', 'cancelled', 'skipped']);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function removeApp(key, id, { fetchImpl = fetch } = {}) {
  await call(fetchImpl, appUrl(id), { method: 'DELETE', headers: auth(key) });
}

export default {
  label: 'Sevalla',
  untested: true,
  // sleep, now, waitMs and pollMs are only there so tests do not have to wait.
  async create(key, { name, token }, { fetchImpl = fetch, sleep = wait, now = Date.now, waitMs = WAIT_MS, pollMs = POLL_MS } = {}) {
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
      // Only hand back an address once Sevalla says the deployment worked: a failed one (for example an image that
      // cannot be pulled) would otherwise be recorded as a host that never answers but is still billed.
      const deadline = now() + waitMs;
      let deployment = await call(fetchImpl, `${appUrl(appId)}/deployments`, { method: 'POST', headers: auth(key), body: {} });
      const deploymentId = deployment?.id;
      if (!deploymentId) throw new Error('Sevalla returned no deployment id');
      const deploymentUrl = `${appUrl(appId)}/deployments/${encodeURIComponent(deploymentId)}`;
      while (deployment?.status !== 'success') {
        if (DEPLOY_FAILED.has(deployment?.status)) throw new Error(`Sevalla deployment ${deploymentId} ended with status "${deployment.status}"`);
        if (now() + pollMs > deadline) throw new Error(`Sevalla deployment ${deploymentId} did not finish within ${Math.round(waitMs / 1000)} s`);
        await sleep(pollMs);
        deployment = await call(fetchImpl, deploymentUrl, { headers: auth(key) });
      }
      // The system domain may only show up once the app is deployed, so look it up after that, within the same budget.
      for (;;) {
        const domains = list(await call(fetchImpl, `${appUrl(appId)}/domains`, { headers: auth(key) }));
        const domain = (domains.find((d) => d.type === 'SYSTEM') || domains[0])?.name;
        if (domain) return { id: appId, url: `https://${domain}` };
        if (now() + pollMs > deadline) throw new Error('Sevalla returned no public domain for the deployed app');
        await sleep(pollMs);
      }
    } catch (err) {
      await removeApp(key, appId, { fetchImpl }).catch(() => {});
      throw err;
    }
  },
  remove: removeApp,
};
