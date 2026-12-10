# ADR: Sevalla as a host provider

**Status:** Accepted
**Date:** 2026-12-11

## Context

[Sevalla](https://sevalla.com) is a hosting platform from Kinsta. It runs applications, managed databases, static sites and object storage. Applications run on Kubernetes clusters on Oracle Cloud, and traffic goes through Cloudflare.

Facts below come from [docs.sevalla.com](https://docs.sevalla.com/llms.txt), its [pricing page](https://sevalla.com/pricing/) and the [OpenAPI spec](https://api.sevalla.com/v3/openapi.json), read on 2026-12-11. Nothing has been run against a real Sevalla account.

- **API:** REST v3 at `https://api.sevalla.com/v3`, with a Bearer API key. It can create an application from a Docker image (`source: "dockerImage"`), add environment variables (with an `is_secret` flag), change the web process size, start a deployment, list domains and delete the application.
- **Runtime:** the image must be `linux/amd64` and listen on `$PORT`, which Sevalla sets (`8080` by default). Each application has one `web` process.
- **Address:** every application gets a `sevalla.app` system domain.
- **Price:** H1 (0.3 CPU, 0.3 GB) costs $5 a month and S1 (0.5 CPU, 1 GB) costs $10, billed by the second. Hibernation scales to zero when idle.
- **Card and credit:** a card is required. New accounts get a one-time $20 credit that lasts one month. There is no forever-free tier.

## Decision

Add `src/providers/sevalla.js` with the same contract as the other connectors (`create(key, {name, token}) -> {id, url}`, `remove(key, id)`), marked `untested: true`.

`create` makes these calls:

1. `GET /resources/clusters`: pick `eu-frankfurt-1`, like the other connectors' Frankfurt region, or the first cluster if Frankfurt is not offered.
2. `POST /applications` with the fleetd image.
3. `POST /applications/{id}/env-vars`: `FLEETD_TOKEN` (marked secret) and `HOST=0.0.0.0`, runtime only. `PORT` is left to Sevalla, so the web process and the image agree without a port override.
4. Find the web process and the `S1` size, and move the process to S1. The default H1 has 0.3 GB, which is under what fleetd needs. If S1 is not listed, keep the default.
5. `POST /applications/{id}/deployments`.
6. `GET /applications/{id}/domains`: return `https://<system domain>`.

If any step after the application exists fails, delete the application and report the original error.

The catalog entry is status `card`, with the $20 one-month credit as the catch.

## Options considered

| Option | Verdict |
| --- | --- |
| Docker image through the REST API (chosen) | Works from a Worker with `fetch`. Same shape as Render and Koyeb. |
| Git source (`publicGit`) | fleetd ships as an image, so building from Git adds a build step and no benefit. |
| Sevalla CLI or Terraform provider | Cannot run inside a Cloudflare Worker. |
| Sevalla MCP server | Built for agents acting on an account, not for a service calling it with a stored key. |

## Risks

- **Not tried on a real account,** like six of the other connectors. The tests pin the requests host sends, not Sevalla's answers.
- **`ghcr.io/flisk-sh/fleetd` is not published yet,** so the deployment will fail until it is. Sevalla then marks the deployment failed. Host has already returned the address, so the cabinet shows a host that does not answer.
- **The system domain may only appear after the first deployment.** If the domain list is still empty, `create` fails and cleans up. A real run will show whether host needs to poll.
- **Cost:** S1 runs all the time unless the user turns on hibernation, so the $20 credit covers one month and then the card is billed.

## Revisit

After the first real-account run, or when fleetd is published.
