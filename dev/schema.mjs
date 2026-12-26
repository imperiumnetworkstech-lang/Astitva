// Creates any tables that are missing (db/schema.sql). Run directly to set up an online database:
//   node --env-file=.env.live dev/schema.mjs
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { pool } from "../api/_lib/db.mjs";

export async function applySchema() {
  const sql = (await readFile(new URL("../db/schema.sql", import.meta.url), "utf8")).replace(/--.*$/gm, "");
  for (const statement of sql.split(";").map(s => s.trim()).filter(Boolean)) await pool.query(statement);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await applySchema();
  const [tables] = await pool.query("SHOW TABLES");
  console.log(`${tables.length} tables ready.`);
  await pool.end();
}
