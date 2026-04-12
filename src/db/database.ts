import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('novellia-pets.db');
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await runMigrations(db);
  return db;
}

async function runMigrations(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      security_question TEXT NOT NULL,
      security_answer_hash TEXT NOT NULL,
      display_name TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      animal_type TEXT NOT NULL,
      breed TEXT DEFAULT '',
      date_of_birth TEXT,
      photo_uri TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vaccines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pet_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      date_administered TEXT NOT NULL,
      notification_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS allergies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pet_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      severity TEXT NOT NULL,
      reactions TEXT NOT NULL DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS medications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pet_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      dosage TEXT NOT NULL,
      instructions TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS dismissed_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pet_id INTEGER NOT NULL,
      alert_key TEXT NOT NULL,
      dismissed_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
      UNIQUE(pet_id, alert_key)
    );
  `);

  // Add columns for existing databases (safe to run multiple times)
  try { await database.execAsync(`ALTER TABLE users ADD COLUMN display_name TEXT DEFAULT ''`); } catch {}
  try { await database.execAsync(`ALTER TABLE users ADD COLUMN phone TEXT DEFAULT ''`); } catch {}
  try { await database.execAsync(`CREATE TABLE IF NOT EXISTS dismissed_alerts (id INTEGER PRIMARY KEY AUTOINCREMENT, pet_id INTEGER NOT NULL, alert_key TEXT NOT NULL, dismissed_at TEXT DEFAULT (datetime('now')), FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE, UNIQUE(pet_id, alert_key))`); } catch {}
}

export async function resetDatabase(): Promise<void> {
  const database = await getDatabase();
  await database.execAsync(`
    DROP TABLE IF EXISTS dismissed_alerts;
    DROP TABLE IF EXISTS medications;
    DROP TABLE IF EXISTS allergies;
    DROP TABLE IF EXISTS vaccines;
    DROP TABLE IF EXISTS pets;
    DROP TABLE IF EXISTS users;
  `);
  await runMigrations(database);
}
