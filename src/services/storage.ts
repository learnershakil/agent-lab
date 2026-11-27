import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { AgentProfile } from '../types/profile';

const DB_NAME = 'agents_lab.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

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
      description TEXT,
      native_storage_id TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      last_opened_at INTEGER
    );
  `);

  // Safe migration for existing databases created before short_description & description were added
  try {
    db.execSync(`ALTER TABLE agent_profiles ADD COLUMN short_description TEXT;`);
  } catch {
    // Column already exists, safe to ignore
  }

  try {
    db.execSync(`ALTER TABLE agent_profiles ADD COLUMN description TEXT;`);
  } catch {
    // Column already exists, safe to ignore
  }
}

export function getAllProfiles(): AgentProfile[] {
  const db = getDb();
  initDatabase();
  const rows = db.getAllSync<{
    id: string;
    name: string;
    short_description: string | null;
    description: string | null;
    native_storage_id: string;
    created_at: number;
    updated_at: number;
    last_opened_at: number | null;
  }>('SELECT * FROM agent_profiles ORDER BY created_at ASC;');

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    shortDescription: r.short_description ?? undefined,
    description: r.description ?? undefined,
    nativeStorageId: r.native_storage_id,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    lastOpenedAt: r.last_opened_at ?? undefined,
  }));
}

export function getProfileById(id: string): AgentProfile | null {
  const db = getDb();
  initDatabase();
  const row = db.getFirstSync<{
    id: string;
    name: string;
    short_description: string | null;
    description: string | null;
    native_storage_id: string;
    created_at: number;
    updated_at: number;
    last_opened_at: number | null;
  }>('SELECT * FROM agent_profiles WHERE id = ?;', [id]);

  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    shortDescription: row.short_description ?? undefined,
    description: row.description ?? undefined,
    nativeStorageId: row.native_storage_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastOpenedAt: row.last_opened_at ?? undefined,
  };
}

export function createProfile(
  name: string,
  shortDescription?: string,
  description?: string
): AgentProfile {
  const db = getDb();
  initDatabase();
  const id = Crypto.randomUUID();
  // Native storage identifier derived from UUID without hyphens
  const cleanId = id.replace(/[^a-zA-Z0-9]/g, '_');
  const nativeStorageId = `agent_profile_${cleanId}`;
  const now = Date.now();

  const cleanShortDesc = shortDescription?.trim() ? shortDescription.trim() : null;
  const cleanDesc = description?.trim() ? description.trim() : null;

  db.runSync(
    'INSERT INTO agent_profiles (id, name, short_description, description, native_storage_id, created_at, updated_at, last_opened_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);',
    [id, name.trim(), cleanShortDesc, cleanDesc, nativeStorageId, now, now, now]
  );

  return {
    id,
    name: name.trim(),
    shortDescription: cleanShortDesc ?? undefined,
    description: cleanDesc ?? undefined,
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
    description?: string;
  }
): AgentProfile {
  const db = getDb();
  initDatabase();
  const existing = getProfileById(id);
  if (!existing) {
    throw new Error(`Profile with id ${id} not found`);
  }

  const now = Date.now();
  const newName = updates.name !== undefined ? updates.name.trim() : existing.name;
  const newShortDesc = updates.shortDescription !== undefined
    ? (updates.shortDescription.trim() ? updates.shortDescription.trim() : null)
    : (existing.shortDescription ?? null);
  const newDesc = updates.description !== undefined
    ? (updates.description.trim() ? updates.description.trim() : null)
    : (existing.description ?? null);

  db.runSync(
    'UPDATE agent_profiles SET name = ?, short_description = ?, description = ?, updated_at = ? WHERE id = ?;',
    [newName, newShortDesc, newDesc, now, id]
  );

  const updated = getProfileById(id);
  if (!updated) {
    throw new Error(`Profile with id ${id} not found after update`);
  }
  return updated;
}

export function updateProfileName(id: string, newName: string): AgentProfile {
  return updateProfileDetails(id, { name: newName });
}

export function updateProfileLastOpened(id: string): void {
  const db = getDb();
  initDatabase();
  const now = Date.now();
  db.runSync(
    'UPDATE agent_profiles SET last_opened_at = ?, updated_at = ? WHERE id = ?;',
    [now, now, id]
  );
}

export function deleteProfile(id: string): void {
  const db = getDb();
  initDatabase();
  db.runSync('DELETE FROM agent_profiles WHERE id = ?;', [id]);
}
