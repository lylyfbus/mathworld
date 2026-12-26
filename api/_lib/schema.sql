CREATE TABLE IF NOT EXISTS students (
  number integer GENERATED ALWAYS AS IDENTITY (START WITH 1001) PRIMARY KEY,
  nickname text NOT NULL,
  pin_hash text NOT NULL,
  fails integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  student integer NOT NULL REFERENCES students(number) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_student ON sessions (student);

CREATE TABLE IF NOT EXISTS progress (
  student integer NOT NULL REFERENCES students(number) ON DELETE CASCADE,
  lesson text NOT NULL,
  state jsonb NOT NULL,
  PRIMARY KEY (student, lesson)
);

CREATE TABLE IF NOT EXISTS rate (
  key text PRIMARY KEY,
  hits integer NOT NULL,
  resets_at timestamptz NOT NULL
);
