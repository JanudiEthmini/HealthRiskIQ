CREATE TABLE IF NOT EXISTS app_login_limits (
    bucket TEXT PRIMARY KEY,
    attempts INTEGER NOT NULL,
    window_started TIMESTAMPTZ NOT NULL DEFAULT NOW()
);