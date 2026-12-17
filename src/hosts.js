// The free places a fleetd pod host can run, as checked from each vendor's public page and our own tries.
// 2026-11-13 first pass; 2026-12-01 a second pass read the vendor's own pricing and docs pages for Railway, Daytona, Deno Deploy, Vercel and Northflank.
// 2026-12-08 E2B added as the first entry a real run proved: fleet's E2B provider passed its full real-account check on 2026-11-13.
// 2026-12-11 Sevalla added from its pricing page, docs and OpenAPI spec (docs/adr/sevalla-provider.md); its connector is not tried.
// 2026-12-17 Railway and Back4app re-read (Railway Free is $5 every month now, not $1), and Altare, VPSFree, GratisVPS and VPSWala added, all from the vendor's own pages; none is tried.
// status: use = proven to work with no card (E2B, 2026-11-13); card = free but wants a card; paid = needs a paid plan;
//         limited = free but it stops or runs out; unchecked = not tested by us.
import data from './hosts.json';

export const CHECKED = '2026-12-17';

// The entries are data, in hosts.json (one object per host: id, name, status, size, card, why, catch, url).
export const HOSTS = data;

export const LABEL = {
  use: 'Use this',
  card: 'Needs a card',
  paid: 'Paid',
  limited: 'Limited',
  unchecked: 'Not tried',
};
