import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { AgentProfile, AppSettings } from '../types/profile';
import { DEFAULT_AGENT_URL, normalizeAgentUrl } from '../utils/security';

const DB_NAME = 'agents_lab.db';
let dbInstance: SQLite.SQLiteDatabase | null = null;

interface ProfileRow {
  id: string;
  name: string;
  short_description: string | null;
  avatar_uri: string | null;
  native_storage_id: string;
  created_at: number;
  updated_at: number;
  last_opened_at: number | null;
}

const mapRow = (r: ProfileRow): AgentProfile => ({
  id: r.id,
  name: r.name,
  shortDescription: r.short_description ?? undefined,
  avatarUri: r.avatar_uri ?? undefined,
  nativeStorageId: r.native_storage_id,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  lastOpenedAt: r.last_opened_at ?? undefined,
});

function getDb(): SQLite.SQLiteDatabase {
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync(DB_NAME);
  }
  return dbInstance;
}

export function initDatabase(): void {
  const db = getDb();
  db.execSync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS agent_profiles (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      short_description TEXT,
      avatar_uri TEXT,
      native_storage_id TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      last_opened_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  for (const col of ['short_description TEXT', 'avatar_uri TEXT']) {
    try {
      db.execSync(`ALTER TABLE agent_profiles ADD COLUMN ${col};`);
    } catch {
      // Column already exists
    }
  }
}

export function getAllProfiles(): AgentProfile[] {
  const db = getDb();
  initDatabase();
  const rows = db.getAllSync<ProfileRow>('SELECT * FROM agent_profiles ORDER BY created_at ASC;');
  return rows.map(mapRow);
}

export function getProfileById(id: string): AgentProfile | null {
  const db = getDb();
  initDatabase();
  const row = db.getFirstSync<ProfileRow>('SELECT * FROM agent_profiles WHERE id = ?;', [id]);
  return row ? mapRow(row) : null;
}

export function createProfile(
  name: string,
  shortDescription?: string,
  avatarUri?: string
): AgentProfile {
  const db = getDb();
  initDatabase();
  const id = Crypto.randomUUID();
  const nativeStorageId = `agent_profile_${id.replace(/[^a-zA-Z0-9]/g, '_')}`;
  const now = Date.now();
  const cleanShort = shortDescription?.trim() || null;
  const cleanAvatar = avatarUri?.trim() || null;

  db.runSync(
    'INSERT INTO agent_profiles (id, name, short_description, avatar_uri, native_storage_id, created_at, updated_at, last_opened_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);',
    [id, name.trim(), cleanShort, cleanAvatar, nativeStorageId, now, now, now]
  );

  return {
    id,
    name: name.trim(),
    shortDescription: cleanShort ?? undefined,
    avatarUri: cleanAvatar ?? undefined,
    nativeStorageId,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
}

export function updateProfileDetails(
  id: string,
  updates: {
    name?: string;
    shortDescription?: string;
    avatarUri?: string | null;
  }
): AgentProfile {
  const db = getDb();
  initDatabase();
  const existing = getProfileById(id);
  if (!existing) throw new Error(`Profile with id ${id} not found`);

  const now = Date.now();
  const newName = updates.name !== undefined ? updates.name.trim() : existing.name;
  const newShort =
    updates.shortDescription !== undefined
      ? updates.shortDescription.trim() || null
      : (existing.shortDescription ?? null);
  const newAvatar =
    updates.avatarUri !== undefined
      ? updates.avatarUri?.trim() || null
      : (existing.avatarUri ?? null);

  db.runSync(
    'UPDATE agent_profiles SET name = ?, short_description = ?, avatar_uri = ?, updated_at = ? WHERE id = ?;',
    [newName, newShort, newAvatar, now, id]
  );

  return getProfileById(id)!;
}

export function updateProfileLastOpened(id: string): void {
  const db = getDb();
  initDatabase();
  const now = Date.now();
  db.runSync('UPDATE agent_profiles SET last_opened_at = ?, updated_at = ? WHERE id = ?;', [
    now,
    now,
    id,
  ]);
}

export function deleteProfile(id: string): void {
  const db = getDb();
  initDatabase();
  db.runSync('DELETE FROM agent_profiles WHERE id = ?;', [id]);
}

export function getAppSettings(): AppSettings {
  const db = getDb();
  initDatabase();
  const rows = db.getAllSync<{ key: string; value: string }>('SELECT key, value FROM app_settings;');
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    defaultUrl: map.get('defaultUrl') || DEFAULT_AGENT_URL,
    appIconUri: map.get('appIconUri') || undefined,
    strictSandbox: map.get('strictSandbox') !== 'false',
  };
}

export function updateAppSettings(updates: Partial<AppSettings>): AppSettings {
  const db = getDb();
  initDatabase();

  if (updates.defaultUrl !== undefined) {
    const normalized = normalizeAgentUrl(updates.defaultUrl);
    db.runSync('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?);', [
      'defaultUrl',
      normalized,
    ]);
  }
  if (updates.appIconUri !== undefined) {
    if (updates.appIconUri) {
      db.runSync('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?);', [
        'appIconUri',
        updates.appIconUri,
      ]);
    } else {
      db.runSync('DELETE FROM app_settings WHERE key = ?;', ['appIconUri']);
    }
  }
  if (updates.strictSandbox !== undefined) {
    db.runSync('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?);', [
      'strictSandbox',
      String(updates.strictSandbox),
    ]);
  }

  return getAppSettings();
}
