// The description of the API for tools and models: /openapi.json (OpenAPI 3.1). test/openapi.test.js compares it with the routes in
// index.js and with what they answer.
import { LABEL } from './hosts.js';

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const jsonOf = (schema) => ({ 'application/json': { schema } });
const object = (properties, optional = []) => ({ type: 'object', additionalProperties: false, properties, required: Object.keys(properties).filter((name) => !optional.includes(name)) });
const list = (items) => ({ type: 'array', items });
const gives = (description, schema) => ({ description, content: jsonOf(schema) });
const problem = (description) => gives(description, ref('Error'));
const text = (description) => ({ type: 'string', ...(description ? { description } : {}) });
const maybe = (type, description) => ({ type: [type, 'null'], description });

const PUBLIC = [];
const WITH_KEY = {
  401: problem('No host key, or one that was revoked or is unknown.'),
  429: { ...problem('More than 120 calls in a minute for your account.'), headers: { 'Retry-After': { description: 'Seconds to wait.', schema: { type: 'integer' } } } },
};
const HOST_ID = { name: 'id', in: 'path', required: true, description: 'The `id` of the host from the list, such as `host_render_srv-1`.', schema: text() };
const HOST = {
  id: text(),
  provider: text('The `id` of the hosting provider.'),
  url: text('Where the pod host listens.'),
  created: { type: 'string', format: 'date-time' },
  removed: maybe('string', 'When it was stopped, or null while it runs.'),
};
const credential = 'token@address, for the Fleet pod provider on https://fleet.flisk.si. It is a secret.';

export const openapi = (origin) => ({
  openapi: '3.1.0',
  info: {
    title: 'Host',
    version: '1',
    summary: 'Start, list and stop pod hosts on your own hosting provider.',
    description: `A pod host runs your agent pods. Host starts it with your own key of a hosting provider, which you connect at ${origin}/console?section=hosts. No money moves through Flisk. Pods on these hosts are not sandboxes: run only code that you trust.`,
    license: { name: 'MIT', identifier: 'MIT' },
  },
  servers: [{ url: origin }],
  security: [{ key: [] }],
  paths: {
    '/v1/hosts-catalog': {
      get: {
        operationId: 'listCatalog',
        summary: 'Free places that can run a pod host, with the catch for each',
        security: PUBLIC,
        responses: { 200: gives('The list, and the day it was checked.', object({ checked: { type: 'string', format: 'date' }, hosts: list(ref('Place')) })) },
      },
    },
    '/v1/sandbox-rating': {
      get: {
        operationId: 'listSandboxes',
        summary: 'Hosted sandboxes, rated by how easily a new user can start',
        security: PUBLIC,
        responses: { 200: gives('The list, best first, and the day it was rated.', object({ rated: { type: 'string', format: 'date' }, sandboxes: list(ref('Sandbox')) })) },
      },
    },
    '/v1/providers': {
      get: {
        operationId: 'listProviders',
        summary: 'Hosting providers, and which of them you connected',
        responses: { 200: gives('Every provider that Host knows. `demo` is only for trying this API: its hosts are pretend, and nothing runs at their address.', object({ providers: list(ref('Provider')) })), ...WITH_KEY },
      },
    },
    '/v1/hosts': {
      get: {
        operationId: 'listHosts',
        summary: 'Your pod hosts, newest first',
        responses: { 200: gives('Up to 100 hosts, with the stopped ones.', object({ hosts: list(ref('Host')) })), ...WITH_KEY },
      },
      post: {
        operationId: 'startHost',
        summary: 'Start a pod host',
        description: 'It runs in your own account at the provider, which may charge you for it. With `demo` nothing is started: the answer has the right shape and an address where nothing runs.',
        requestBody: { required: true, content: jsonOf(object({ provider: text('The `id` of a provider that you connected.') })) },
        responses: {
          201: gives('The host was started.', ref('StartedHost')),
          400: problem('We do not know this provider, or you have not connected it.'),
          ...WITH_KEY,
          502: problem('The provider refused. The message says why.'),
        },
      },
    },
    '/v1/hosts/{id}': {
      parameters: [HOST_ID],
      get: {
        operationId: 'getHost',
        summary: 'One pod host, with its credential',
        responses: { 200: gives('The host.', ref('HostWithCredential')), ...WITH_KEY, 404: problem('You have no such host.') },
      },
      delete: {
        operationId: 'stopHost',
        summary: 'Stop a pod host',
        description: 'Removes it at the provider, with everything on it. Stopping it again changes nothing.',
        responses: {
          200: gives('It is gone.', object({ ok: { type: 'boolean' }, alreadyGone: { type: 'boolean', description: 'It was stopped before.' } }, ['alreadyGone'])),
          400: problem('You disconnected its provider, so Host cannot reach it.'),
          ...WITH_KEY,
          404: problem('You have no such host.'),
          502: problem('The provider refused. The message says why.'),
        },
      },
    },
  },
  components: {
    securitySchemes: { key: { type: 'http', scheme: 'bearer', description: `A key that starts with host_. Make one at ${origin}/console?section=keys and keep it on your server.` } },
    schemas: {
      Host: object(HOST),
      HostWithCredential: object({ ...HOST, credential: maybe('string', `${credential} null when Host cannot read it any more.`) }),
      StartedHost: object({ id: HOST.id, provider: HOST.provider, url: HOST.url, token: text('The secret of this pod host.'), credential: text(credential) }),
      Provider: object({ id: text(), label: text('Its name.'), connected: { type: 'boolean' }, untested: { type: 'boolean', description: 'true when we have not tried it with a real account.' } }),
      Place: object({
        id: text(),
        name: text(),
        status: { enum: Object.keys(LABEL), description: 'use: works without a card. card: free, but wants a card. paid: needs a paid plan. limited: free, but it stops or runs out. unchecked: we have not tried it.' },
        size: text(),
        card: { type: 'boolean', description: 'true when it asks for a card.' },
        why: text(),
        catch: text(),
        url: text(),
      }),
      Sandbox: object({
        id: text(),
        name: text(),
        url: text(),
        card: maybe('boolean', 'true when it asks for a card, null when we could not tell.'),
        credit: text('The free credit in words.'),
        creditUsd: { type: 'number', description: 'The free credit in US dollars.' },
        link: maybe('boolean', 'true when a port gets a public https link, null when we could not tell.'),
        linkHow: text(),
        price: text('In words, mostly for one hour of use.'),
        note: text(),
        source: text(),
        inFleet: { type: 'boolean', description: 'true when Fleet can start it.' },
        score: { type: 'number', description: 'Out of 100: no card 50, a link 40, free credit up to 10.' },
      }, ['inFleet']),
      Error: object({ error: text('One sentence that says what is wrong.') }),
    },
  },
});
