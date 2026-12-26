// npm run make-admin -- someone@example.com
// Makes an existing member an admin. They must sign up on the site first.
import { pool } from "../api/_lib/db.mjs";
const email = (process.argv[2] || "").trim().toLowerCase();
if (!email) { console.error("Add the email: npm run make-admin -- someone@example.com"); process.exit(1); }
const [r] = await pool.query("UPDATE users SET role = 'admin' WHERE email = ?", [email]);
console.log(r.affectedRows ? `${email} is now an admin.` : `No account with ${email} yet. Sign up on the site first, then run this again.`);
await pool.end();
