// Shows ASTITVA's tables in phpMyAdmin (see-tables.bat). Uses its own copy of XAMPP's phpMyAdmin,
// so XAMPP's settings and other databases aren't touched, and Apache isn't needed.
import { spawn } from "node:child_process";
import { cpSync, existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { portOpen, startMysql, waitForPort } from "./mysql.mjs";

const PORT = 5630, URL_ = `http://localhost:${PORT}/index.php?route=/database/structure&db=astitva`;
const { DATABASE_URL, MYSQL_BIN, MYSQL_DATA } = process.env;
const db = new URL(DATABASE_URL);
const xampp = path.resolve(MYSQL_BIN, "../..");
const viewer = path.join(path.dirname(path.resolve(MYSQL_DATA)), "astitva-phpmyadmin");
const open = () => spawn("cmd", ["/c", "start", "", URL_.replace(/&/g, "^&")], { stdio: "ignore", windowsVerbatimArguments: true });

if (await portOpen(PORT)) { console.log("Already running: " + URL_); open(); }
else {
  if (!existsSync(path.join(viewer, "config.inc.php"))) {
    console.log("Setting up the table viewer (first time only)...");
    cpSync(path.join(xampp, "phpMyAdmin"), viewer, { recursive: true, filter: (f) => path.basename(f) !== "config.inc.php" });
    // The password isn't written here: it's handed over from .env each time.
    writeFileSync(path.join(viewer, "config.inc.php"), `<?php
$cfg['blowfish_secret'] = '${randomBytes(16).toString("hex")}';
$cfg['Servers'][1] = [
  'verbose' => 'ASTITVA', 'host' => '127.0.0.1', 'port' => getenv('ASTITVA_DB_PORT'),
  'auth_type' => 'config', 'user' => getenv('ASTITVA_DB_USER'), 'password' => getenv('ASTITVA_DB_PASSWORD'),
  'only_db' => 'astitva',
];
$cfg['VersionCheck'] = false;
$cfg['SendErrorReports'] = 'never';
$cfg['PmaNoRelation_DisableWarning'] = true;
`);
  }
  if (!await portOpen(+db.port)) { startMysql(MYSQL_BIN, MYSQL_DATA); await waitForPort(+db.port); }
  const php = spawn(path.join(xampp, "php", "php.exe"), ["-S", `127.0.0.1:${PORT}`, "-t", viewer], {
    stdio: "ignore",
    env: { ...process.env, ASTITVA_DB_PORT: db.port, ASTITVA_DB_USER: decodeURIComponent(db.username), ASTITVA_DB_PASSWORD: decodeURIComponent(db.password) }
  });
  php.on("exit", () => process.exit());
  await waitForPort(PORT);
  console.log(`\nASTITVA's tables: ${URL_}\nKeep this window open while you look. Close it when you're done.`);
  open();
}
