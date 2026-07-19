import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

let instance: DatabaseSync | null = null

export function useDb(): DatabaseSync {
  if (instance) return instance

  const file = resolve(process.cwd(), '.data', 'li-translate.db')
  mkdirSync(dirname(file), { recursive: true })

  const db = new DatabaseSync(file)
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec('PRAGMA foreign_keys = ON;')

  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      video_name    TEXT,
      source_lang   TEXT,
      duration_ms   INTEGER DEFAULT 0,
      status        TEXT DEFAULT 'draft',
      created_at    INTEGER NOT NULL,
      updated_at    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tracks (
      id          TEXT PRIMARY KEY,
      project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      lang        TEXT NOT NULL,
      label       TEXT,
      kind        TEXT NOT NULL DEFAULT 'source',
      cues        TEXT NOT NULL DEFAULT '[]',
      style       TEXT NOT NULL DEFAULT '{}',
      created_at  INTEGER NOT NULL,
      updated_at  INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tracks_project ON tracks(project_id);
  `)

  for (const col of [
    "stage TEXT DEFAULT 'idle'",
    'progress REAL DEFAULT 0',
    "message TEXT DEFAULT ''"
  ]) {
    try {
      db.exec(`ALTER TABLE projects ADD COLUMN ${col}`)
    } catch {
      /* column already exists */
    }
  }

  instance = db
  return db
}

export function now(): number {
  return Date.now()
}
