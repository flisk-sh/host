import { expect, test } from 'bun:test';
import sevalla from '../src/providers/sevalla.js';
import { FLEETD_IMAGE } from '../src/providers/http.js';

const API = 'https://api.sevalla.com/v3';
const APP = `${API}/applications/app-1`;

function createHost({
  clusters = [{ id: 'c-us', location: 'us-central1' }, { id: 'c-fra', location: 'eu-frankfurt-1' }],
  sizes = [{ id: 'h1', name: 'H1' }, { id: 's1', name: 'S1' }],
  deployStatus = 200,
  domains = [{ name: 'custom.example.com', type: 'CUSTOM' }, { name: 'fleetd-x.sevalla.app', type: 'SYSTEM' }],
  deleteStatus = 200,
} = {}) {
  const requests = [];
  const bodies = {};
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
    if (method === 'POST' && url === `${APP}/deployments`) return Response.json({ message: 'deploy rejected' }, { status: deployStatus });
    if (method === 'GET' && url === `${APP}/domains`) return Response.json({ data: domains });
    if (method === 'DELETE' && url === APP) return new Response(null, { status: deleteStatus });
    throw new Error(`Unexpected request: ${method} ${url}`);
  };
  return { result: sevalla.create('svl_example', { name: 'test-host', token: 'tok' }, { fetchImpl }), requests, bodies };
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
  `GET ${APP}/domains`,
];

test('Sevalla makes an S1 app from the fleetd image in Frankfurt and returns its sevalla.app address', async () => {
  const { result, requests, bodies } = createHost();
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

test('Sevalla tries to delete an app with no domain without hiding the original error', async () => {
  const { result, requests } = createHost({ domains: [], deleteStatus: 500 });
  await expect(result).rejects.toThrow('Sevalla returned no public domain yet');
  expect(requests).toEqual([...FULL, `DELETE ${APP}`]);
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
