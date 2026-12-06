CREATE TABLE IF NOT EXISTS bird_guesses (
  event_id TEXT PRIMARY KEY NOT NULL,
  recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  mode TEXT NOT NULL CHECK (mode IN ('identify', 'type')),
  shown_bird TEXT NOT NULL,
  guessed_bird TEXT,
  correct INTEGER GENERATED ALWAYS AS (guessed_bird IS shown_bird) VIRTUAL,
  offered_birds TEXT NOT NULL CHECK (json_valid(offered_birds))
);
