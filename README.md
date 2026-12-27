# host

host.flisk.si is a short list of free places to run a fleetd pod host (for fleet.flisk.si), with the catch for each.

The public catalog lives in [`src/hosts.json`](src/hosts.json). The home page is [`src/home.js`](src/home.js), its look is in [`src/home-css.js`](src/home-css.js), its text in [`src/copy/`](src/copy), and its moving parts in [`public/assets/`](public/assets) ([why it looks like this](docs/adr/home-in-the-treg-style.md)). The project is a Cloudflare Worker with a D1 database.

Host keeps one row a login with its GitHub id (`host_people`, `src/people.js`): a login name can pass to another person, the id cannot. It is set at sign-in, filled for older rows from `api.github.com/users/<login>`, and left empty where the account is newer than the rows.

## Run locally

Install [Bun](https://bun.sh/) first, then start the local demo environment:

```bash
bun install
bun scripts/dev.mjs
```

The local server uses a demo provider, a fake database, and automatic sign-in, so no OAuth application or provider keys are needed for a first run. Open the URL printed by `bun scripts/dev.mjs` (for example `http://localhost:8798`) to try the cabinet locally.

## Test

Run the complete test suite from the repository root:

```bash
bun test
```

The tests cover the catalog, cabinet API, ratings, security headers, and theme metadata.

Refresh `docs/bench/five-second.json` after catalog changes that affect the first screen:

```bash
bun -e 'import { handle } from "./src/index.js"; const html = await (await handle(new Request("https://host.flisk.si/"))).text(); const start = html.indexOf("<h1>"); const nfEnd = html.indexOf("</article>", html.indexOf("id=\"northflank\"")) + "</article>".length; await Bun.write("docs/bench/five-second.json", JSON.stringify({ measuredAt: new Date().toISOString(), entries: [{ page: "http://localhost:8798/", width: 375, height: 812, html: html.slice(start, nfEnd) }] }, null, 2) + "\n");'
```

## Deploy

Merging to `main` deploys host.flisk.si by itself: [`deploy.yml`](.github/workflows/deploy.yml) runs the tests, applies `schema.sql` and `migrations/`, deploys and checks the live site. To deploy your own copy, create a D1 database (the committed `wrangler.toml` expects `flisk-inference`; update `database_name` and `database_id` in `wrangler.toml` for your own Cloudflare account), apply [`schema.sql`](schema.sql), and deploy the Worker with Wrangler:

```bash
bunx wrangler@4 d1 create flisk-inference
bunx wrangler@4 d1 execute flisk-inference --remote --file=schema.sql
bunx wrangler@4 deploy
```

Production deployment requires a D1 database named `flisk-inference` (apply [`schema.sql`](schema.sql)), and these secrets/variables. People sign in through [login.flisk.si](https://github.com/flisk-sh/login); host has no sign-in of its own.

- `SESSION_SECRET`
- `LOGIN_PUBLIC_KEY`: in `wrangler.toml`, the public key from `https://login.flisk.si/key`
- `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` (optional): a higher limit when host asks GitHub which account has an old login
- `PROVIDER_KEYS_SECRET` (32+ characters)
- `PUBLIC_ORIGIN=https://host.flisk.si`

Seven provider connectors are currently marked `untested: true` in `src/providers/`: Fly, Koyeb, Northflank, Railway, Render, Sevalla, and SnapDeploy. Sevalla waits up to 120 s for its first deployment to succeed before it returns a host, and deletes the application if the deployment fails or runs out of time; why it is connected this way: [docs/adr/sevalla-provider.md](docs/adr/sevalla-provider.md).

Card needs differ by provider: Fly and Koyeb need a card, Northflank needs one only to create a service, and Render, Railway, and SnapDeploy need none; see `src/hosts.json`. Keep this README list in sync whenever the `untested` flags in `src/providers/` change.

The `ghcr.io/flisk-sh/fleetd` image is not published yet.

E2B is the first option a real run proved: fleet's E2B provider passed its full
real-account check on 2026-11-13, and the catalog marks it **Use this**. E2B is
not a fleetd Docker host; fleet calls its sandbox API directly, so connect an
E2B key in fleet instead. Every other entry in the catalog comes from the
vendor's own pages and is marked as such.

## Cabinet (host.flisk.si/console)

Sign in with GitHub, connect your own hosting-provider keys (encrypted, never shown again), start fleetd hosts, and get a `token@address` credential for fleet's **Fleet pod** provider. No money moves through Flisk. Same shape as fleet's cabinet.

API (Bearer `host_...` key): `GET /v1/providers`, `GET|POST /v1/hosts`, `GET|DELETE /v1/hosts/:id`. The public catalog JSON moved to `/v1/hosts-catalog`. `/openapi.json` describes every call (`src/openapi.js`); a test compares it with the routes.
