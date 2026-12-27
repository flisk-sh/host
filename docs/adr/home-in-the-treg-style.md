# ADR: the home page in the treg.to style

**Status:** Accepted
**Date:** 2026-12-27

## Context

Albert asked for the Flisk developer sites to get the layout and the motion of [treg.to](https://treg.to), and approved it from a mock of the Inference site on 2026-12-27. Each site has its own decision record. This one is for host.flisk.si.

The old home page was one long list. All 19 entries had the same weight, so a person had to read them all to learn that most ask for a card, or stop after a while.

## Decision

**The look**, the same on every site that gets this style:

- Paper background with a dot grid, thin frame lines with a small plus at each section corner, large light headings, and one short phrase in pixel letters (Handjet).
- One accent colour for each site. Host's is the blue of its own icon: `#2b54e0` on light, `#9dbaff` on dark.
- We take the layout ideas and the motion. We do not take text, pictures, logos or code from treg.to.

**What Host shows with it:**

| Part | What it says |
|---|---|
| First screen | An agent that needs a computer, Host's mark in 3D, and a line to each of the five groups in the list |
| The list | All hosts, by group. The first sentence of each catch is always in view; the rest opens |
| Offer and catch | Five hosts: what the page offers, and what to expect |
| Memory | The free machines by size, from each vendor's own figure |
| Set up, connect, time | The same guides as before. Each connector that has not run on a real account says so |

**Rules:**

- Facts come from the code: `src/hosts.json`, `src/providers/`, `src/limit.js`. The tests check that every number in the memory chart is quoted from the host's entry.
- The header and the footer are the shared `bar.js` and `footer.js`. Host has no footer of its own.
- The page works without script: the list, the code and the numbers are in the HTML. `public/assets/home.js` adds the tabs and the motion.
- The 3D mark (three.js r128, MIT, 600 KB before compression) loads after the page, and not on a data saver. Until then, and without WebGL, the flat icon stands in its place.
- With `prefers-reduced-motion` nothing moves by itself.
- Fonts, scripts and vendor marks for this page are served by Host itself or by flisk.si. The vendor marks only name the vendor. They come from [Simple Icons](https://simpleicons.org) (CC0), except E2B and Daytona, which it does not have.

The other pages (`/rating`, `/docs`, `/console`) keep their layout and get the same colours, header and buttons.

## Options considered

| Option | Verdict |
|---|---|
| New layout for the home page, new colours for the rest (chosen) | The home page is where people decide. The other pages are tools and stay as people know them. |
| Colours only | Does not answer the request: the layout and the motion are the point. |
| A 3D rack with one server for each host | Tried in an early mock. 19 thin servers are hard to tap and to read on a phone. |

## Consequences

- A new host needs an entry in `src/hosts.json` and `src/zh.js`, as before. A mark in `public/assets/logos/` is optional; without one the page shows two letters.
- The Fleet, Podlytics and Host switcher is not in the header on phones, where it took a row of its own. Fleet is in the shared header and footer.
- To go back, revert the pull request: no data and no address changed.
