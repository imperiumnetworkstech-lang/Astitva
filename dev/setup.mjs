// npm run setup: makes ASTITVA's own MySQL database on this computer and writes .env.
// It uses XAMPP's MySQL program but keeps its data in a separate folder and port, so it
// never touches the databases of your other projects. Does nothing if .env already exists.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import crypto from "node:crypto";
import mysql from "mysql2/promise";
import { startMysql, waitForPort } from "./mysql.mjs";

const BIN = process.env.MYSQL_BIN || "C:/xampp/mysql/bin";
const DATA = process.env.MYSQL_DATA || join(homedir(), "astitva-mysql").replaceAll("\\", "/");
const PORT = 3307;
const secret = () => crypto.randomBytes(18).toString("hex");

if (existsSync(".env")) { console.log(".env is already here, so the database is set up. Use: npm start"); process.exit(0); }
if (existsSync(DATA)) { console.error(`${DATA} already exists but there is no .env. Not touching it.`); process.exit(1); }
if (!existsSync(`${BIN}/mysql_install_db.exe`)) { console.error(`Couldn't find MySQL in ${BIN}. Install XAMPP first.`); process.exit(1); }

const root = secret(), password = secret();
execFileSync(`${BIN}/mysql_install_db.exe`, [`--datadir=${DATA}`, `--password=${root}`, `--port=${PORT}`], { stdio: "inherit" });
// Only this computer can connect.
const ini = readFileSync(`${DATA}/my.ini`, "utf8");
writeFileSync(`${DATA}/my.ini`, ini.replace("[client]", "bind-address=127.0.0.1\ncharacter-set-server=utf8mb4\nmax_allowed_packet=16M\n[client]"));
startMysql(BIN, DATA);
await waitForPort(PORT);

const db = await mysql.createConnection({ host: "127.0.0.1", port: PORT, user: "root", password: root });
await db.query("CREATE DATABASE IF NOT EXISTS astitva CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
for (const host of ["localhost", "127.0.0.1"]) {
  await db.query(`CREATE USER 'astitva'@'${host}' IDENTIFIED BY '${password}'`);
  await db.query(`GRANT ALL PRIVILEGES ON astitva.* TO 'astitva'@'${host}'`);
}
await db.end();

writeFileSync(".env", `# Made by npm run setup, for this computer only. Never share or commit this file.
DATABASE_URL=mysql://astitva:${password}@127.0.0.1:${PORT}/astitva
MYSQL_BIN=${BIN}
MYSQL_DATA=${DATA}
MYSQL_ROOT_PASSWORD=${root}
ALLOW_TEST_PAYMENTS=1
GOOGLE_CLIENT_ID=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
SMTP_HOST=
SMTP_PORT=465
SMTP_USER=
SMTP_PASSWORD=
MAIL_FROM=
`);
console.log("\nDatabase ready. Now run: npm start");
process.exit(0);
