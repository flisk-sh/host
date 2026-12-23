-- host storage on D1. Never a provider key in plain text.
CREATE TABLE IF NOT EXISTS host_keys (
  hash TEXT PRIMARY KEY,        -- SHA-256 of the host key
  id TEXT NOT NULL,             -- first 12 characters of the hash, shown and used to revoke
  login TEXT NOT NULL,          -- GitHub login
  name TEXT NOT NULL,
  hint TEXT NOT NULL DEFAULT '',
  created TEXT,
  last_used TEXT
);
CREATE INDEX IF NOT EXISTS host_keys_login ON host_keys (login);

-- Hosting-provider keys connected in the cabinet, encrypted with PROVIDER_KEYS_SECRET (src/vault.js).
CREATE TABLE IF NOT EXISTS host_provider_keys (
  login TEXT NOT NULL,
  provider TEXT NOT NULL,
  sealed TEXT NOT NULL,          -- base64(iv || AES-GCM ciphertext)
  hint TEXT NOT NULL,            -- last 4 characters
  created TEXT NOT NULL,
  PRIMARY KEY (login, provider)
);

-- Pod hosts (fleetd) host started, one row each. The fleetd token is sealed like a provider key.
CREATE TABLE IF NOT EXISTS host_hosts (
  n INTEGER PRIMARY KEY AUTOINCREMENT,
  login TEXT NOT NULL,
  ref TEXT NOT NULL,             -- host_<provider>_<provider id>
  provider TEXT NOT NULL,
  url TEXT NOT NULL,
  sealed_token TEXT NOT NULL,
  created TEXT NOT NULL,
  removed TEXT
);
CREATE INDEX IF NOT EXISTS host_hosts_login ON host_hosts (login, created);
CREATE INDEX IF NOT EXISTS host_hosts_ref ON host_hosts (login, ref);

-- The hosting provider a person starts hosts on by default (the picker in the cabinet). Never a key.
CREATE TABLE IF NOT EXISTS host_prefs (
  login TEXT PRIMARY KEY,
  default_provider TEXT NOT NULL,
  updated TEXT NOT NULL
);

-- Which GitHub account a login name belongs to (connectors ADR 0136): a name can pass to someone else, the numeric id cannot.
CREATE TABLE IF NOT EXISTS host_people (
  login TEXT PRIMARY KEY,
  github_id INTEGER,            -- NULL: not known (not asked yet, no such account, or the name was reused)
  checked TEXT                  -- when GitHub was asked; NULL = still to fill
);
CREATE INDEX IF NOT EXISTS host_people_to_fill ON host_people (login) WHERE github_id IS NULL AND checked IS NULL;

-- Things that work once and then expire: used service tokens of account, and the people deleted in the last hour (src/person.js).
CREATE TABLE IF NOT EXISTS host_once (
  state TEXT PRIMARY KEY,
  expires INTEGER NOT NULL      -- unix seconds
);
