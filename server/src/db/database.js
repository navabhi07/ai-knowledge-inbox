import initSqlJs from 'sql.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export async function openDatabase(path) {
  const SQL = await initSqlJs();
  let fileBuffer = null;
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
    if (existsSync(path)) fileBuffer = readFileSync(path);
  }

  const rawDb = fileBuffer ? new SQL.Database(fileBuffer) : new SQL.Database();
  const persist = () => {
    if (path !== ':memory:') writeFileSync(path, Buffer.from(rawDb.export()));
  };

  const db = {
    exec(sql) {
      rawDb.exec(sql);
      if (sql.trim().toUpperCase() === 'COMMIT') persist();
    },
    prepare(sql) {
      return {
        run(...params) {
          rawDb.run(sql, params);
          const res = rawDb.exec('SELECT last_insert_rowid() AS id');
          const lastInsertRowid = res[0]?.values[0]?.[0] ?? 0;
          return { lastInsertRowid };
        },
        all(...params) {
          const stmt = rawDb.prepare(sql);
          stmt.bind(params);
          const rows = [];
          while (stmt.step()) rows.push(stmt.getAsObject());
          stmt.free();
          return rows;
        },
      };
    },
  };

  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_type TEXT NOT NULL CHECK (source_type IN ('note','url')),
      title TEXT NOT NULL,
      url TEXT,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chunks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      position INTEGER NOT NULL,
      text TEXT NOT NULL,
      embedding TEXT NOT NULL,
      embedding_model TEXT NOT NULL
    );
  `);
  persist();
  return db;
}
