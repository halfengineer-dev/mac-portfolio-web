import pg from "pg";

const { Pool } = pg;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  phone TEXT UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner',
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS phone TEXT UNIQUE;

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_token TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  expires_at BIGINT NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions(user_id);

CREATE TABLE IF NOT EXISTS cms_kv (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS about_blocks (
  id TEXT PRIMARY KEY,
  section_key TEXT NOT NULL,
  block_type TEXT NOT NULL DEFAULT 'rich',
  title TEXT NOT NULL,
  content_json JSONB NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,
  company TEXT NOT NULL,
  job_title TEXT NOT NULL,
  employment_type TEXT NOT NULL DEFAULT 'Full-time',
  start_date TEXT NOT NULL,
  end_date TEXT,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  location TEXT NOT NULL DEFAULT '',
  logo_url TEXT,
  description TEXT NOT NULL DEFAULT '',
  responsibilities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  technologies_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  company_website TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS educations (
  id TEXT PRIMARY KEY,
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  field_of_study TEXT NOT NULL DEFAULT '',
  start_year TEXT NOT NULL,
  end_year TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  logo_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  icon TEXT,
  proficiency INTEGER,
  show_proficiency BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_description TEXT NOT NULL DEFAULT '',
  detailed_description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Full Stack',
  project_status TEXT NOT NULL DEFAULT 'Shipped',
  logo_url TEXT,
  thumbnail_url TEXT,
  cover_image_url TEXT,
  gallery_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  technologies_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  frameworks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  languages_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  database_info TEXT NOT NULL DEFAULT '',
  infrastructure TEXT NOT NULL DEFAULT '',
  architecture_summary TEXT NOT NULL DEFAULT '',
  live_url TEXT,
  github_url TEXT,
  play_store_url TEXT,
  app_store_url TEXT,
  demo_url TEXT,
  docs_url TEXT,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  show_in_finder BOOLEAN NOT NULL DEFAULT TRUE,
  show_on_desktop BOOLEAN NOT NULL DEFAULT FALSE,
  show_in_listing BOOLEAN NOT NULL DEFAULT TRUE,
  show_in_safari BOOLEAN NOT NULL DEFAULT TRUE,
  show_in_recruiter BOOLEAN NOT NULL DEFAULT TRUE,
  key_features_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  challenges TEXT NOT NULL DEFAULT '',
  contribution TEXT NOT NULL DEFAULT '',
  technical_highlights_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  screenshots_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  video_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS show_in_recruiter BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS resumes (
  id TEXT PRIMARY KEY,
  original_filename TEXT NOT NULL,
  display_name TEXT NOT NULL,
  version_label TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  storage_key TEXT NOT NULL,
  public_url TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  state TEXT NOT NULL DEFAULT 'archived',
  uploaded_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_resumes_single_active ON resumes(is_active) WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS finder_folders (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  parent_id TEXT REFERENCES finder_folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'custom',
  icon TEXT NOT NULL DEFAULT '/images/folder.png',
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  allow_admin_edit BOOLEAN NOT NULL DEFAULT TRUE,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  created_by TEXT,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE finder_folders ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE finder_folders ADD COLUMN IF NOT EXISTS allow_admin_edit BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE finder_folders ADD COLUMN IF NOT EXISTS created_by TEXT;
ALTER TABLE finder_folders ADD COLUMN IF NOT EXISTS updated_by TEXT;
ALTER TABLE finder_folders ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS admin_folder_unlocks (
  session_id TEXT NOT NULL REFERENCES admin_sessions(id) ON DELETE CASCADE,
  folder_id TEXT NOT NULL REFERENCES finder_folders(id) ON DELETE CASCADE,
  unlocked_by TEXT,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (session_id, folder_id)
);

CREATE TABLE IF NOT EXISTS finder_documents (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  folder_id TEXT NOT NULL REFERENCES finder_folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'txt',
  subtitle TEXT NOT NULL DEFAULT '',
  draft_content TEXT NOT NULL DEFAULT '',
  published_content TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT 'text/plain',
  storage_key TEXT,
  storage_provider TEXT NOT NULL DEFAULT 'local',
  media_asset_id TEXT,
  url_href TEXT,
  internal_url TEXT,
  image_url TEXT,
  source_type TEXT NOT NULL DEFAULT 'system',
  created_by TEXT,
  updated_by TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE finder_documents ADD COLUMN IF NOT EXISTS storage_provider TEXT NOT NULL DEFAULT 'local';
ALTER TABLE finder_documents ADD COLUMN IF NOT EXISTS media_asset_id TEXT;
ALTER TABLE finder_documents ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'system';
ALTER TABLE finder_documents ADD COLUMN IF NOT EXISTS created_by TEXT;
ALTER TABLE finder_documents ADD COLUMN IF NOT EXISTS updated_by TEXT;
ALTER TABLE finder_documents ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS wallpapers (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Custom Wallpapers',
  wallpaper_type TEXT NOT NULL DEFAULT 'image',
  preview_url TEXT,
  desktop_url TEXT,
  light_url TEXT,
  dark_url TEXT,
  light_gradient TEXT,
  dark_gradient TEXT,
  solid_color TEXT,
  source_attribution TEXT NOT NULL DEFAULT '',
  original_storage_key TEXT,
  file_size BIGINT NOT NULL DEFAULT 0,
  resolution_json JSONB,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  default_mode TEXT NOT NULL DEFAULT 'dynamic',
  auto_transition BOOLEAN NOT NULL DEFAULT TRUE,
  crossfade_ms INTEGER NOT NULL DEFAULT 2800,
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_wallpapers_single_default ON wallpapers(is_default) WHERE is_default = TRUE;

CREATE TABLE IF NOT EXISTS wallpaper_scenes (
  id TEXT PRIMARY KEY,
  wallpaper_id TEXT NOT NULL REFERENCES wallpapers(id) ON DELETE CASCADE,
  scene_key TEXT NOT NULL,
  label TEXT NOT NULL,
  image_url TEXT NOT NULL,
  start_hour DOUBLE PRECISION NOT NULL DEFAULT 0,
  end_hour DOUBLE PRECISION NOT NULL DEFAULT 24,
  appearance TEXT NOT NULL DEFAULT 'light',
  luma DOUBLE PRECISION,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dock_applications (
  app_id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  icon_url TEXT,
  custom_icon TEXT,
  description TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'window',
  visible_in_dock BOOLEAN NOT NULL DEFAULT TRUE,
  visible_on_desktop BOOLEAN NOT NULL DEFAULT FALSE,
  default_launch BOOLEAN NOT NULL DEFAULT FALSE,
  dock_order INTEGER NOT NULL DEFAULT 0,
  status_label TEXT NOT NULL DEFAULT 'Installed',
  rounded_squircle BOOLEAN NOT NULL DEFAULT FALSE,
  focus_only_on_reclick BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS music_tracks (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  album TEXT NOT NULL DEFAULT 'Singles',
  genre TEXT NOT NULL DEFAULT 'Music',
  year INTEGER,
  duration DOUBLE PRECISION,
  audio_url TEXT NOT NULL,
  cover_url TEXT,
  artist_image_url TEXT,
  lyrics_url TEXT,
  storage_key TEXT,
  file_size BIGINT NOT NULL DEFAULT 0,
  mime_type TEXT NOT NULL DEFAULT 'audio/mpeg',
  default_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS music_playlists (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_url TEXT,
  track_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS safari_links (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  favicon TEXT,
  category TEXT NOT NULL DEFAULT 'favorite',
  accent TEXT NOT NULL DEFAULT '#007aff',
  folder_id TEXT NOT NULL DEFAULT 'favorites',
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS social_links (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '/icons/atom.svg',
  bg_color TEXT NOT NULL DEFAULT '#24292f',
  display_order INTEGER NOT NULL DEFAULT 0,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  display_label TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  storage_key TEXT NOT NULL UNIQUE,
  public_url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'general',
  sha256 TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cms_snapshots (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  state TEXT NOT NULL,
  version INTEGER NOT NULL,
  payload_json JSONB NOT NULL,
  published_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cms_snapshots_state_ver ON cms_snapshots(scope, state, version DESC);

CREATE TABLE IF NOT EXISTS content_versions (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  summary TEXT NOT NULL,
  previous_json JSONB,
  next_json JSONB,
  admin_user_id TEXT,
  admin_username TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_content_versions_lookup ON content_versions(entity_type, entity_id, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  admin_user_id TEXT,
  admin_username TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS contact_submissions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  opportunity_type TEXT NOT NULL DEFAULT 'Full-time position',
  message TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'recruiter-mode',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_contact_submissions_created ON contact_submissions(created_at DESC);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name, created_at DESC);
`;

const poolRegistry = new Map();

export async function openCmsDatabase(databaseUrl) {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required for PostgreSQL CMS connection.");
  }
  if (poolRegistry.has(databaseUrl)) {
    const existing = poolRegistry.get(databaseUrl);
    await existing.readyPromise;
    return existing.pool;
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    max: 15,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
  });

  const readyPromise = (async () => {
    const client = await pool.connect();
    try {
      await client.query(SCHEMA_SQL);
    } finally {
      client.release();
    }
  })();

  poolRegistry.set(databaseUrl, { pool, readyPromise });
  try {
    await readyPromise;
  } catch (err) {
    poolRegistry.delete(databaseUrl);
    await pool.end().catch(() => {});
    throw err;
  }
  return pool;
}

export async function closeCmsDatabase(databaseUrl) {
  const entry = poolRegistry.get(databaseUrl);
  if (entry) {
    poolRegistry.delete(databaseUrl);
    await entry.pool.end();
  }
}

export async function runInTransaction(db, fn) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Ignore rollback errors
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function queryAll(db, sql, params = []) {
  const res = await db.query(sql, params);
  return res.rows;
}

export async function queryOne(db, sql, params = []) {
  const res = await db.query(sql, params);
  return res.rows[0] || null;
}

export async function execSql(db, sql, params = []) {
  return db.query(sql, params);
}

export async function getKv(db, key, fallback = null) {
  const row = await queryOne(db, "SELECT value_json FROM cms_kv WHERE key = $1", [key]);
  if (!row) return fallback;
  return row.value_json ?? fallback;
}

export async function setKv(db, key, value, nowIso = new Date().toISOString()) {
  await db.query(
    `INSERT INTO cms_kv (key, value_json, updated_at)
     VALUES ($1, $2::jsonb, $3)
     ON CONFLICT(key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = EXCLUDED.updated_at`,
    [key, JSON.stringify(value), nowIso]
  );
}
