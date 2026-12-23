-- Things that work once and then expire: used service tokens of account, and the people deleted in the last hour (src/person.js).
CREATE TABLE IF NOT EXISTS host_once (
  state TEXT PRIMARY KEY,
  expires INTEGER NOT NULL      -- unix seconds
);
