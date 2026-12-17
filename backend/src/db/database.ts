import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { Pool, PoolClient } from 'pg';

const require = createRequire(import.meta.url);

export interface DbClient {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[]; rowCount: number }>;
  release?: () => void;
}

export interface DatabaseAdapter {
  isPostgres: boolean;
  init(): Promise<void>;
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[]; rowCount: number }>;
  transaction<T>(fn: (client: DbClient) => Promise<T>): Promise<T>;
}

/**
 * Converts PostgreSQL-style $1, $2 placeholders to SQLite ? placeholders.
 */
function pgToSqliteSql(sql: string): string {
  return sql.replace(/\$(\d+)/g, '?');
}

class PostgresAdapter implements DatabaseAdapter {
  isPostgres = true;
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
  }

  async init(): Promise<void> {
    const schemaPath = path.resolve(process.cwd(), 'db/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    await this.pool.query(schema);
    await this.pool.query(`
      ALTER TABLE movies ADD COLUMN IF NOT EXISTS ticket_price NUMERIC(10, 2) NOT NULL DEFAULT 250.00;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS job_title VARCHAR(120) NOT NULL DEFAULT '';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS permissions TEXT NOT NULL DEFAULT '[]';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
      ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
      ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('customer', 'admin', 'staff'));
    `);
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<{ rows: T[]; rowCount: number }> {
    const res = await this.pool.query(sql, params);
    return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
  }

  async transaction<T>(fn: (client: DbClient) => Promise<T>): Promise<T> {
    const client: PoolClient = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const wrapped: DbClient = {
        query: async <R = Record<string, unknown>>(sql: string, params: unknown[] = []) => {
          const res = await client.query(sql, params);
          return { rows: res.rows as R[], rowCount: res.rowCount ?? res.rows.length };
        },
      };
      const result = await fn(wrapped);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

class SqliteAdapter implements DatabaseAdapter {
  isPostgres = false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private db: any;

  constructor(dbPath: string) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const { DatabaseSync } = require('node:sqlite');
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA journal_mode = WAL;');
  }

  async init(): Promise<void> {
    const sqliteSchema = `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        contact_number TEXT,
        role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'staff')),
        job_title TEXT NOT NULL DEFAULT '',
        permissions TEXT NOT NULL DEFAULT '[]',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS movies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        synopsis TEXT NOT NULL,
        genre TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
        age_rating TEXT NOT NULL DEFAULT 'PG-13',
        rating REAL NOT NULL DEFAULT 8.5,
        ticket_price REAL NOT NULL DEFAULT 250,
        release_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'now_showing' CHECK (status IN ('now_showing', 'coming_soon', 'archived')),
        is_featured INTEGER NOT NULL DEFAULT 0,
        director TEXT NOT NULL,
        cast_list TEXT NOT NULL,
        poster_url TEXT NOT NULL,
        backdrop_url TEXT NOT NULL,
        trailer_url TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS cinema_branches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        city TEXT NOT NULL,
        address TEXT NOT NULL,
        phone TEXT NOT NULL,
        amenities TEXT NOT NULL DEFAULT 'Dolby Atmos, IMAX Laser, Recliner VIP',
        image_url TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS theaters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id INTEGER NOT NULL REFERENCES cinema_branches(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        theater_number INTEGER NOT NULL,
        format TEXT NOT NULL DEFAULT '2D' CHECK (format IN ('2D', '3D', 'IMAX', '4DX')),
        total_rows INTEGER NOT NULL DEFAULT 8,
        seats_per_row INTEGER NOT NULL DEFAULT 12,
        screen_width REAL NOT NULL DEFAULT 18.0,
        UNIQUE (branch_id, theater_number)
      );

      CREATE TABLE IF NOT EXISTS seat_categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        price REAL NOT NULL CHECK (price >= 0),
        color_hex TEXT NOT NULL,
        description TEXT
      );

      CREATE TABLE IF NOT EXISTS seats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        theater_id INTEGER NOT NULL REFERENCES theaters(id) ON DELETE CASCADE,
        category_id INTEGER NOT NULL REFERENCES seat_categories(id),
        row_label TEXT NOT NULL,
        seat_number INTEGER NOT NULL,
        seat_code TEXT NOT NULL,
        pos_x REAL NOT NULL DEFAULT 0,
        pos_y REAL NOT NULL DEFAULT 0,
        pos_z REAL NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        UNIQUE (theater_id, seat_code)
      );

      CREATE TABLE IF NOT EXISTS showtimes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
        theater_id INTEGER NOT NULL REFERENCES theaters(id) ON DELETE CASCADE,
        screening_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        format TEXT NOT NULL DEFAULT '2D' CHECK (format IN ('2D', '3D', 'IMAX', '4DX')),
        base_price_multiplier REAL NOT NULL DEFAULT 1.00,
        status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled', 'completed')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS reservations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reference_code TEXT NOT NULL UNIQUE,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        showtime_id INTEGER NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
        customer_name TEXT NOT NULL,
        customer_email TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        subtotal REAL NOT NULL,
        booking_fee REAL NOT NULL DEFAULT 30.00,
        total_amount REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
        qr_payload TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS reservation_seats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reservation_id INTEGER NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
        showtime_id INTEGER NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
        seat_id INTEGER NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
        price_paid REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('held', 'reserved', 'cancelled')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE UNIQUE INDEX IF NOT EXISTS uq_active_showtime_seat
        ON reservation_seats (showtime_id, seat_id)
        WHERE status IN ('held', 'reserved');

      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reservation_id INTEGER NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
        amount REAL NOT NULL,
        payment_method TEXT NOT NULL DEFAULT 'card',
        transaction_ref TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('pending', 'paid', 'refunded', 'failed')),
        paid_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS movie_reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        author_name TEXT NOT NULL,
        rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
        comment TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `;
    this.db.exec(sqliteSchema);

    // Idempotent SQLite migrations for existing databases
    const movieCols = this.db.prepare('PRAGMA table_info(movies)').all() as Array<{ name: string }>;
    if (!movieCols.some((c) => c.name === 'ticket_price')) {
      this.db.exec('ALTER TABLE movies ADD COLUMN ticket_price REAL NOT NULL DEFAULT 250');
    }

    const userTableSqlRow = this.db
      .prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'")
      .get() as { sql?: string } | undefined;
    if (userTableSqlRow?.sql && !userTableSqlRow.sql.includes("'staff'")) {
      this.db.exec(`
        PRAGMA foreign_keys = OFF;
        CREATE TABLE users_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          contact_number TEXT,
          role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'staff')),
          job_title TEXT NOT NULL DEFAULT '',
          permissions TEXT NOT NULL DEFAULT '[]',
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT INTO users_new (id, full_name, email, password_hash, contact_number, role, job_title, permissions, is_active, created_at)
        SELECT
          id,
          full_name,
          email,
          password_hash,
          contact_number,
          role,
          CASE WHEN role = 'admin' THEN 'Lead Administrator' ELSE '' END,
          CASE WHEN role = 'admin' THEN '["analytics","movies","showtimes","reservations","cinemas"]' ELSE '[]' END,
          1,
          created_at
        FROM users;
        DROP TABLE users;
        ALTER TABLE users_new RENAME TO users;
        PRAGMA foreign_keys = ON;
      `);
    }
  }

  private runQuery<T = Record<string, unknown>>(sql: string, params: unknown[] = []): { rows: T[]; rowCount: number } {
    const converted = pgToSqliteSql(sql).trim();
    const stmt = this.db.prepare(converted);
    const upper = converted.toUpperCase();
    const hasReturning = /\bRETURNING\b/i.test(converted);
    if (upper.startsWith('SELECT') || upper.startsWith('WITH') || hasReturning) {
      const rows = stmt.all(...params) as T[];
      return { rows, rowCount: rows.length };
    } else {
      const info = stmt.run(...params);
      return { rows: [] as T[], rowCount: Number(info.changes ?? 0) };
    }
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<{ rows: T[]; rowCount: number }> {
    return this.runQuery<T>(sql, params);
  }

  async transaction<T>(fn: (client: DbClient) => Promise<T>): Promise<T> {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const client: DbClient = {
        query: async <R = Record<string, unknown>>(sql: string, params: unknown[] = []) => {
          return this.runQuery<R>(sql, params);
        },
      };
      const result = await fn(client);
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }
}

let adapterInstance: DatabaseAdapter | null = null;

export function getDb(): DatabaseAdapter {
  if (!adapterInstance) {
    const databaseUrl = process.env.DATABASE_URL;
    if (databaseUrl) {
      adapterInstance = new PostgresAdapter(databaseUrl);
    } else {
      const sqlitePath = path.resolve(process.cwd(), 'data/cinematic.db');
      adapterInstance = new SqliteAdapter(sqlitePath);
    }
  }
  return adapterInstance;
}
