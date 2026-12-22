-- Every login that already has rows, so the Worker can ask GitHub for each one's id (src/people.js). Runs once.
CREATE TABLE IF NOT EXISTS host_people (
  login TEXT PRIMARY KEY,
  github_id INTEGER,            -- NULL: not known (not asked yet, no such account, or the name was reused)
  checked TEXT                  -- when GitHub was asked; NULL = still to fill
);
CREATE INDEX IF NOT EXISTS host_people_to_fill ON host_people (login) WHERE github_id IS NULL AND checked IS NULL;
INSERT OR IGNORE INTO host_people (login) SELECT login FROM host_keys;
INSERT OR IGNORE INTO host_people (login) SELECT login FROM host_provider_keys;
INSERT OR IGNORE INTO host_people (login) SELECT login FROM host_hosts;
INSERT OR IGNORE INTO host_people (login) SELECT login FROM host_prefs;
