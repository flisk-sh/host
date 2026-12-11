import { expect, test } from 'bun:test';
import sevalla from '../src/providers/sevalla.js';
import { FLEETD_IMAGE } from '../src/providers/http.js';

const API = 'https://api.sevalla.com/v3';
const APP = `${API}/applications/app-1`;
const DEP = `${APP}/deployments/dep-1`;

function createHost({
  clusters = [{ id: 'c-us', location: 'us-central1' }, { id: 'c-fra', location: 'eu-frankfurt-1' }],
  sizes = [{ id: 'h1', name: 'H1' }, { id: 's1', name: 'S1' }],
  deployStatus = 200,
  // Status the POST answers with, then one status per GET of the deployment (the last one repeats).
  statuses = ['waiting', 'success'],
  domains = [{ name: 'custom.example.com', type: 'CUSTOM' }, { name: 'fleetd-x.sevalla.app', type: 'SYSTEM' }],
  // Domain lists per GET of the domains, the last one repeats. Defaults to `domains` every time.
  domainLists = [domains],
  deleteStatus = 200,
  deployBody,
  waitMs = 30_000,
  pollMs = 5_000,
} = {}) {
  const requests = [];
  const bodies = {};
  const slept = [];
  let clock = 0;
  let polls = 0;
  let domainCalls = 0;
  const at = (arr, i) => arr[Math.min(i, arr.length - 1)];
  const fetchImpl = async (url, { method, headers, body }) => {
    requests.push(`${method} ${url}`);
    if (body) bodies[`${method} ${url}`] = [...(bodies[`${method} ${url}`] || []), JSON.parse(body)];
    expect(headers.authorization).toBe('Bearer svl_example');
    if (method === 'GET' && url === `${API}/resources/clusters`) return Response.json(clusters);
    if (method === 'POST' && url === `${API}/applications`) return Response.json({ id: 'app-1' }, { status: 201 });
    if (method === 'POST' && url === `${APP}/env-vars`) return Response.json({ id: 'env' }, { status: 201 });
    if (method === 'GET' && url === `${APP}/processes`) return Response.json({ data: [{ id: 'p-web', type: 'web' }] });
    if (method === 'GET' && url === `${API}/resources/process-resource-types`) return Response.json(sizes);
    if (method === 'PATCH' && url === `${APP}/processes/p-web`) return Response.json({ id: 'p-web' });
    if (method === 'POST' && url === `${APP}/deployments`) {
      if (deployStatus !== 200) return Response.json({ message: 'deploy rejected' }, { status: deployStatus });
      return Response.json(deployBody ?? { id: 'dep-1', app_id: 'app-1', status: statuses[0] });
    }
    if (method === 'GET' && url === DEP) return Response.json({ id: 'dep-1', status: at(statuses, ++polls) });
    if (method === 'GET' && url === `${APP}/domains`) return Response.json({ data: at(domainLists, domainCalls++) });
    if (method === 'DELETE' && url === APP) return new Response(null, { status: deleteStatus });
    throw new Error(`Unexpected request: ${method} ${url}`);
  };
  const sleep = async (ms) => {
    slept.push(ms);
    clock += ms;
  };
  const result = sevalla.create('svl_example', { name: 'test-host', token: 'tok' }, { fetchImpl, sleep, now: () => clock, waitMs, pollMs });
  return { result, requests, bodies, slept };
}

const FULL = [
  `GET ${API}/resources/clusters`,
  `POST ${API}/applications`,
  `POST ${APP}/env-vars`,
  `POST ${APP}/env-vars`,
  `GET ${APP}/processes`,
  `GET ${API}/resources/process-resource-types`,
  `PATCH ${APP}/processes/p-web`,
  `POST ${APP}/deployments`,
  `GET ${DEP}`,
  `GET ${APP}/domains`,
];

test('Sevalla makes an S1 app from the fleetd image in Frankfurt and returns its sevalla.app address', async () => {
  const { result, requests, bodies, slept } = createHost();
  expect(await result).toEqual({ id: 'app-1', url: 'https://fleetd-x.sevalla.app' });
  expect(requests).toEqual(FULL);
  expect(bodies[`POST ${API}/applications`]).toEqual([
    { display_name: 'test-host', cluster_id: 'c-fra', source: 'dockerImage', docker_image: FLEETD_IMAGE },
  ]);
  expect(bodies[`POST ${APP}/env-vars`]).toEqual([
    { key: 'FLEETD_TOKEN', value: 'tok', is_runtime: true, is_buildtime: false, is_secret: true },
    { key: 'HOST', value: '0.0.0.0', is_runtime: true, is_buildtime: false, is_secret: false },
  ]);
  expect(bodies[`PATCH ${APP}/processes/p-web`]).toEqual([{ resource_type_id: 's1' }]);
  expect(slept).toEqual([5_000]);
});

test('Sevalla waits through several polls until the deployment succeeds', async () => {
  const { result, requests, slept } = createHost({ statuses: ['waiting', 'waiting', 'inProgress', null, 'success'] });
  expect(await result).toEqual({ id: 'app-1', url: 'https://fleetd-x.sevalla.app' });
  expect(requests.filter((r) => r === `GET ${DEP}`)).toHaveLength(4);
  expect(slept).toEqual([5_000, 5_000, 5_000, 5_000]);
  expect(requests).not.toContain(`DELETE ${APP}`);
});

test('Sevalla does not poll when the deployment already succeeded', async () => {
  const { result, requests, slept } = createHost({ statuses: ['success'] });
  await result;
  expect(requests).not.toContain(`GET ${DEP}`);
  expect(slept).toEqual([]);
});

for (const status of ['failed', 'cancelled', 'skipped']) {
  test(`Sevalla deletes the app and reports it when the deployment ends ${status}`, async () => {
    const { result, requests } = createHost({ statuses: ['waiting', 'inProgress', status] });
    await expect(result).rejects.toThrow(`Sevalla deployment dep-1 ended with status "${status}"`);
    expect(requests).toEqual([...FULL.slice(0, 8), `GET ${DEP}`, `GET ${DEP}`, `DELETE ${APP}`]);
  });
}

test('Sevalla gives up on a deployment that never finishes, within the budget, and deletes the app', async () => {
  const { result, requests, slept } = createHost({ statuses: ['inProgress'], waitMs: 30_000, pollMs: 5_000 });
  await expect(result).rejects.toThrow('Sevalla deployment dep-1 did not finish within 30 s');
  expect(slept.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(30_000);
  expect(requests.filter((r) => r === `GET ${DEP}`)).toHaveLength(6);
  expect(requests.at(-1)).toBe(`DELETE ${APP}`);
  expect(requests).not.toContain(`GET ${APP}/domains`);
});

test('Sevalla keeps the failed-deployment error when deleting the app also fails', async () => {
  const { result, requests } = createHost({ statuses: ['failed'], deleteStatus: 500 });
  await expect(result).rejects.toThrow('Sevalla deployment dep-1 ended with status "failed"');
  expect(requests.at(-1)).toBe(`DELETE ${APP}`);
});

test('Sevalla keeps the timeout error when deleting the app also fails', async () => {
  const { result } = createHost({ statuses: ['waiting'], deleteStatus: 500 });
  await expect(result).rejects.toThrow('did not finish within 30 s');
});

test('Sevalla deletes the app if the deployment answer has no id', async () => {
  const { result, requests } = createHost({ deployBody: { status: 'waiting' } });
  await expect(result).rejects.toThrow('Sevalla returned no deployment id');
  expect(requests).toEqual([...FULL.slice(0, 8), `DELETE ${APP}`]);
});

test('Sevalla looks the domain up only after the deployment succeeds and waits for it to appear', async () => {
  const { result, requests } = createHost({ domainLists: [[], [], [{ name: 'fleetd-x.sevalla.app', type: 'SYSTEM' }]] });
  expect(await result).toEqual({ id: 'app-1', url: 'https://fleetd-x.sevalla.app' });
  expect(requests.indexOf(`GET ${APP}/domains`)).toBeGreaterThan(requests.indexOf(`GET ${DEP}`));
  expect(requests.filter((r) => r === `GET ${APP}/domains`)).toHaveLength(3);
});

test('Sevalla falls back to the first cluster when Frankfurt is not offered', async () => {
  const { result, bodies } = createHost({ clusters: [{ id: 'c-us', location: 'us-central1' }] });
  await result;
  expect(bodies[`POST ${API}/applications`][0].cluster_id).toBe('c-us');
});

test('Sevalla keeps the default size when S1 is not offered', async () => {
  const { result, requests } = createHost({ sizes: [{ id: 'h1', name: 'H1' }] });
  await result;
  expect(requests).not.toContain(`PATCH ${APP}/processes/p-web`);
});

test('Sevalla refuses a key with no cluster before making anything', async () => {
  const { result, requests } = createHost({ clusters: [] });
  await expect(result).rejects.toThrow('Sevalla returned no cluster for this key');
  expect(requests).toEqual([`GET ${API}/resources/clusters`]);
});

test('Sevalla deletes the new app if its deployment is rejected', async () => {
  const { result, requests } = createHost({ deployStatus: 422 });
  await expect(result).rejects.toThrow('HTTP 422: deploy rejected');
  expect(requests).toEqual([...FULL.slice(0, 8), `DELETE ${APP}`]);
});

test('Sevalla tries to delete an app whose domain never appears without hiding the original error', async () => {
  const { result, requests, slept } = createHost({ domains: [], deleteStatus: 500 });
  await expect(result).rejects.toThrow('Sevalla returned no public domain for the deployed app');
  expect(slept.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(30_000);
  expect(requests.slice(0, FULL.length)).toEqual(FULL);
  expect(requests.at(-1)).toBe(`DELETE ${APP}`);
});

test('Sevalla removes a host by deleting its app', async () => {
  const seen = [];
  await sevalla.remove('svl_example', 'app-1', {
    fetchImpl: async (url, { method }) => {
      seen.push(`${method} ${url}`);
      return new Response(null, { status: 200 });
    },
  });
  expect(seen).toEqual([`DELETE ${APP}`]);
});
