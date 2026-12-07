-- Migration number: 0001 	 initial schema
CREATE TABLE players (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  name_key    TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE submissions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  plate        TEXT NOT NULL,              -- canonical, e.g. 'GUH123'
  player_id    INTEGER NOT NULL REFERENCES players(id),
  is_new       INTEGER NOT NULL DEFAULT 0, -- 1 if first-ever sighting of this plate
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_submissions_plate  ON submissions(plate);
CREATE INDEX idx_submissions_player ON submissions(player_id);
