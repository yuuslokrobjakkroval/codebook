CREATE TABLE IF NOT EXISTS codebook_lesson_progress (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);
