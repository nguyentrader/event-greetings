PRAGMA foreign_keys = ON;

CREATE TABLE admins (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1))
);

CREATE TABLE occasions (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_vi TEXT NOT NULL,
    description TEXT,
    occasion_type TEXT NOT NULL
        CHECK (occasion_type IN ('standard', 'custom')),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    preview_url TEXT,
    configuration TEXT NOT NULL DEFAULT '{}',
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE greeting_contents (
    id TEXT PRIMARY KEY,
    occasion_id TEXT NOT NULL UNIQUE,
    recipient_name TEXT,
    audience TEXT,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    event_date TEXT,
    lunar_year INTEGER,
    template_id TEXT,
    publication_status TEXT NOT NULL DEFAULT 'draft'
        CHECK (publication_status IN ('draft', 'published')),
    published_at INTEGER,
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (occasion_id) REFERENCES occasions(id)
        ON DELETE CASCADE,
    FOREIGN KEY (template_id) REFERENCES templates(id)
        ON DELETE SET NULL
);

CREATE TABLE admin_sessions (
    id TEXT PRIMARY KEY,
    admin_id TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (admin_id) REFERENCES admins(id)
        ON DELETE CASCADE
);

CREATE TABLE login_rate_limits (
    id TEXT PRIMARY KEY,
    attempts INTEGER NOT NULL DEFAULT 0,
    window_started_at INTEGER NOT NULL,
    locked_until INTEGER,
    updated_at INTEGER NOT NULL
);

CREATE TABLE media_assets (
    id TEXT PRIMARY KEY,
    occasion_id TEXT,
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    media_type TEXT NOT NULL
        CHECK (media_type IN ('image', 'audio', 'video', 'other')),
    file_size INTEGER,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (occasion_id) REFERENCES occasions(id)
        ON DELETE SET NULL
);

CREATE TABLE publication_logs (
    id TEXT PRIMARY KEY,
    occasion_id TEXT NOT NULL,
    action TEXT NOT NULL
        CHECK (action IN ('publish', 'unpublish')),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (occasion_id) REFERENCES occasions(id)
        ON DELETE CASCADE
);
