# Privacy

<!-- gel:privacy facts=d46176d7 -->

This page says what this app stores and who it talks to. GEL wrote it from what the code does, so it only lists what the code shows. Where GEL could not read a fact, the page says so.

## What is stored

The database holds these tables and fields:

- `host_hosts`: created, login, n, provider, ref, removed, sealed_token, url
- `host_keys`: created, hash, hint, id, last_used, login, name
- `host_people`: checked, github_id, login
- `host_prefs`: default_provider, login, updated
- `host_provider_keys`: created, hint, login, provider, sealed

## Cookies

GEL found no cookie names in the code it can read. This does not mean no cookie is set: a name built at run time is unread.

## Other services

The code calls or loads these hosts:

- flisk.sh (a script: flisk.sh/a.js)
- flisk.si (a script: flisk.si/assets/bar.js)
- flisk.si and raw.githubusercontent.com (the typeface, Flisk Sans: a stylesheet from flisk.si, font files from GitHub)

Fonts: the typeface, Flisk Sans, loads from GitHub (raw.githubusercontent.com, with its stylesheet from flisk.si), so GitHub receives your IP address. The code font, JetBrains Mono, is served from this site.

## Signing in

Sign-in goes through login.flisk.si (GitHub).

## What is public

GEL found nothing here in the code it can read.

## Contact

Questions or a request to remove your data: open an issue at https://github.com/flisk-sh/host/issues.

Last generated: 2026-12-22
