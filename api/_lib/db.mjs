// The one place that talks to MySQL.
import mysql from "mysql2/promise";

const { DATABASE_URL, DATABASE_SSL, DATABASE_CA } = process.env;
if (!DATABASE_URL) throw new Error("DATABASE_URL is not set");

export const pool = mysql.createPool({
  uri: DATABASE_URL,
  connectionLimit: 5,
  timezone: "Z",
  charset: "utf8mb4",
  decimalNumbers: true,
  stringifyObjects: true, // an object sent where text is expected can never become SQL
  ...(DATABASE_SSL === "1" ? { ssl: { rejectUnauthorized: true, ...(DATABASE_CA ? { ca: DATABASE_CA } : {}) } } : {})
});

// Pass `conn` to run inside a transaction.
export async function rows(sql, params = [], conn = pool) { return (await conn.query(sql, params))[0]; }
export async function one(sql, params = [], conn = pool) { return (await rows(sql, params, conn))[0] || null; }
export const run = rows;

// Saves a { column: value } row; with `update`, changes those columns if the row is already there.
const columns = (o) => Object.keys(o).map(k => `\`${k}\` = ?`).join(", ");
export function insert(table, row, conn = pool, update = null) {
  return run(`INSERT INTO ${table} SET ${columns(row)}${update ? ` ON DUPLICATE KEY UPDATE ${columns(update)}` : ""}`, [...Object.values(row), ...(update ? Object.values(update) : [])], conn);
}
export function updateById(table, id, values) {
  return run(`UPDATE ${table} SET ${columns(values)} WHERE id = ?`, [...Object.values(values), id]);
}

// Everything inside happens, or none of it does.
export async function transaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
}

// MySQL hands JSON columns back parsed, MariaDB (XAMPP) as text.
export const json = (v) => typeof v === "string" ? JSON.parse(v) : v;
