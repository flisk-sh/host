# ADR: people bring their own hosting account

**Status:** Accepted by the owner
**Date:** 2026-12-26

## Decision

- A host runs on the person's own account at a hosting platform, with the key they connect. They pay the platform. No money moves through Flisk, and Flisk pays for no hosts.
- Host lists free places and says the catch of each. Those are offers of the platforms, not of Flisk.
- What Flisk gives for free is a little of its AI model. [Inference](https://github.com/flisk-sh/flisk-inference/blob/main/docs/adr/0006-own-account-first-and-a-little-free-model.md) decides how much.
- An app that needs a computer, such as Learn, does not decide this for itself. Pods at sandbox providers are decided in [Fleet](https://github.com/flisk-sh/fleet/blob/main/docs/adr/own-accounts.md). What belongs to which of the two is in [fleet and host](fleet-and-host.md).

## Context

Host already works this way. The owner asked to write it down here on 2026-12-26, after the same question was answered in Learn, where it does not belong.

## Considered options

- **Flisk pays for a shared host for everybody.** Rejected: the budget is $0, and strangers' programs would run in Flisk's name.
- **Leave it to each app.** Rejected by the owner: every app would answer it again, and differently.

## Consequences

- Good: Flisk's cost stays $0, whatever a person starts.
- Bad: some platforms ask for a card before the first host. The list says which.
- Nothing changes in the code, the keys or the limits.
