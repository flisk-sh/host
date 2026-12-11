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
5. `POST /applications/{id}/deployments`, then `GET /applications/{id}/deployments/{deployment_id}` every 5 s until the status is `success`. `waiting`, `inProgress` (and a missing status) mean keep waiting; `failed`, `cancelled` and `skipped` are failures. The whole wait has a 120 s budget, because `create` runs inside one Worker request; that is at most 24 status checks, well under the Worker subrequest limit.
6. `GET /applications/{id}/domains`, only after the deployment succeeded, retried within the same budget until a domain shows up: return `https://<system domain>`.

If any step after the application exists fails, including a failed deployment or running out of the budget, delete the application and report the original error. Host never records a host whose deployment did not succeed.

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
- **`ghcr.io/flisk-sh/fleetd` is not published yet,** so the deployment will fail until it is. `create` waits for the deployment result, so the user gets a "Sevalla refused: deployment ... ended with status \"failed\"" error and the application is deleted; no host is recorded and nothing keeps billing. Until the image is published, Sevalla cannot start a working host.
- **A slow first deployment can hit the 120 s budget.** Pulling and starting the image usually takes less, but if it takes longer `create` reports a timeout and deletes the application, and the user can try again. A real run will show whether the budget is right.
- **The system domain may only appear after the first deployment.** `create` asks for it only after the deployment succeeded and retries within the budget. If it still has not appeared, `create` fails and cleans up.
- **If deleting the application fails** during cleanup, the original error is still reported, but the application may be left on the account; the user would have to delete it in the Sevalla dashboard.
- **Cost:** S1 runs all the time unless the user turns on hibernation, so the $20 credit covers one month and then the card is billed.

## Revisit

After the first real-account run, or when fleetd is published.
