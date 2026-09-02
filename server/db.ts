import initSqlJs, { Database } from 'sql.js';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';

const dbPath = path.join(process.cwd(), 'data', 'corvane.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db: Database;

export function saveDatabase(): void {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  } catch (err) {
    console.error('[SQLite] Error persisting database to disk:', err);
  }
}

// Run SQL command
export async function runSql(sql: string, params: any[] = []): Promise<{ lastID: number; changes: number }> {
  if (!db) throw new Error('Database not initialized');
  db.run(sql, params);
  saveDatabase();
  
  let lastID = 0;
  try {
    const res = db.exec("SELECT last_insert_rowid() as id");
    if (res.length > 0 && res[0].values.length > 0) {
      lastID = Number(res[0].values[0][0]) || 0;
    }
  } catch (err) {
    // Ignore if not an insert
  }
  
  return { lastID, changes: 1 };
}

// Get single row
export async function getSql<T = any>(sql: string, params: any[] = []): Promise<T | undefined> {
  if (!db) throw new Error('Database not initialized');
  const stmt = db.prepare(sql);
  stmt.bind(params);
  let result: T | undefined = undefined;
  if (stmt.step()) {
    result = stmt.getAsObject() as T;
  }
  stmt.free();
  return result;
}

// Get all rows
export async function allSql<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  if (!db) throw new Error('Database not initialized');
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return results;
}

export interface UserRow {
  id: number;
  name: string | null;
  surname: string | null;
  username: string;
  email: string;
  password_hash: string;
  plan: string;
  created_at: string;
  email_verified: number;
  usage_count: number;
  bonus_credits?: number;
  last_usage_reset: string | null;
  avatar_url: string | null;
  api_key: string | null;
  token_version: number;
}

// Initialize database schema and auto-migrate from users.json if needed
export async function initDatabase(): Promise<void> {
  const SQL = await initSqlJs();

  const loadFromDiskOrFresh = () => {
    if (fs.existsSync(dbPath)) {
      try {
        const filebuffer = fs.readFileSync(dbPath);
        db = new SQL.Database(filebuffer);
        console.log(`[SQLite WASM] Loaded existing database from ${dbPath}`);
      } catch (err) {
        console.error('[SQLite WASM] Failed to load existing database file, initializing fresh:', err);
        if (fs.existsSync(dbPath)) {
          try { fs.unlinkSync(dbPath); } catch (e) {}
        }
        db = new SQL.Database();
      }
    } else {
      db = new SQL.Database();
      console.log(`[SQLite WASM] Initialized new database instance`);
    }
  };

  loadFromDiskOrFresh();

  const createTables = async () => {
    // Create users table with UNIQUE constraints
    await runSql(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        surname TEXT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        plan TEXT DEFAULT 'free',
        created_at TEXT NOT NULL,
        email_verified INTEGER DEFAULT 1,
        usage_count INTEGER DEFAULT 0,
        bonus_credits INTEGER DEFAULT 40,
        last_usage_reset TEXT,
        avatar_url TEXT,
        api_key TEXT,
        token_version INTEGER DEFAULT 0
      );
    `);

    try {
      await runSql(`ALTER TABLE users ADD COLUMN bonus_credits INTEGER DEFAULT 0;`);
    } catch (e) {
      // Column may already exist
    }

    // Create api_cost_logs table for tracking real API costs separately from credits charged
    await runSql(`
      CREATE TABLE IF NOT EXISTS api_cost_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_email TEXT NOT NULL,
        action_type TEXT NOT NULL,
        tokens_used INTEGER DEFAULT 0,
        estimated_cost_usd REAL DEFAULT 0.0,
        credits_charged INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
    `);

    // Create project_messages table for persisting WebBuilder chat history
    await runSql(`
      CREATE TABLE IF NOT EXISTS project_messages (
        project_id TEXT PRIMARY KEY,
        messages_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
  };

  try {
    await createTables();
  } catch (err: any) {
    console.error('[SQLite WASM] Corrupted schema or database image detected. Resetting database file...', err);
    if (fs.existsSync(dbPath)) {
      try { fs.unlinkSync(dbPath); } catch (e) {}
    }
    db = new SQL.Database();
    await createTables();
  }

  console.log('[SQLite WASM] Database schema initialized with UNIQUE constraints and project_messages table.');

  // Auto-migrate legacy users.json data if present
  const usersJsonPath = path.join(process.cwd(), 'users.json');
  if (fs.existsSync(usersJsonPath)) {
    try {
      const rawData = fs.readFileSync(usersJsonPath, 'utf8');
      const legacyUsers = JSON.parse(rawData);

      if (Array.isArray(legacyUsers) && legacyUsers.length > 0) {
        console.log(`[SQLite Migration] Found ${legacyUsers.length} legacy users in users.json. Migrating...`);
        for (const u of legacyUsers) {
          if (!u.email) continue;
          const email = u.email.toLowerCase().trim();
          const username = (u.username || email.split('@')[0])
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9_]/g, '_');
          const name = u.name || null;
          const surname = u.surname || null;
          const passwordHash = u.passwordHash || u.password_hash || (await bcrypt.hash('password123', 12));
          const plan = u.plan || 'plus';
          const createdAt = u.createdAt || u.created_at || new Date().toISOString();

          // Check if user already exists
          const existing = await getSql('SELECT id FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?', [email, username]);
          if (!existing) {
            await runSql(
              `INSERT INTO users (name, surname, username, email, password_hash, plan, created_at, email_verified)
               VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
              [name, surname, username, email, passwordHash, plan, createdAt]
            );
            console.log(`[SQLite Migration] Migrated user: ${email} (${username})`);
          }
        }
      }
    } catch (err: any) {
      console.error('[SQLite Migration] Error reading or migrating users.json:', err.message);
    }
  }

  // Ensure default guest user exists
  const guestUser = await getSql('SELECT id FROM users WHERE LOWER(email) = ?', ['guest@example.com']);
  if (!guestUser) {
    const guestHash = await bcrypt.hash('password123', 12);
    await runSql(
      `INSERT INTO users (name, surname, username, email, password_hash, plan, created_at, email_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      ['Guest', 'User', 'guest_agency', 'guest@example.com', guestHash, 'plus', new Date().toISOString()]
    );
    console.log('[SQLite WASM] Created default guest user: guest@example.com');
  }

  saveDatabase();
}
