// Double-click make-admin.bat: makes an account an admin and, if wanted, gives it a new password.
// The role is saved on the account in Firebase Authentication, where no member can change it.
import { createInterface } from "node:readline";
import { auth, connect } from "../api/_lib/firebase.mjs";
import { listAdmins, setAdmin } from "../api/_lib/auth.mjs";

const lines = createInterface({ input: process.stdin })[Symbol.asyncIterator]();
async function ask(question) {
  process.stdout.write(question);
  const { value, done } = await lines.next();
  if (done) { console.log("\nStopped. Nothing more was changed."); process.exit(1); }
  return value.trim();
}

try {
  connect();
  const admins = await listAdmins();
  console.log("\nASTITVA: choose the admin\n");
  if (admins.length) console.log(`Admin now: ${admins.map(a => a.email).join(", ")}\n`);
  const usual = admins.length === 1 ? admins[0].email : "";

  let email = "";
  while (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) email = (await ask(`Admin email${usual ? ` (press Enter for ${usual})` : ""}: `) || usual).toLowerCase();
  let account = await auth().getUserByEmail(email).catch(e => { if (e.code === "auth/user-not-found") return null; throw e; });

  let password = null;
  while (password === null || (password.length < 6 && !(account && !password))) {
    if (password !== null) console.log("Use at least 6 characters.");
    password = await ask(account ? "New password (press Enter to keep the old one): " : "Choose a password (at least 6 characters): ");
  }
  if (!account) account = await auth().createUser({ email, password, displayName: email.split("@")[0] });
  else if (password) await auth().updateUser(account.uid, { password });
  await setAdmin(account.uid, true);

  for (const other of admins.filter(a => a.uid !== account.uid)) {
    if (/^n/i.test(await ask(`Should ${other.email} stay an admin too? (Enter = yes, n = no): `))) await setAdmin(other.uid, false);
  }
  console.log(`\nDone. ${email} is an admin.\nLog in at http://localhost:5620/admin (start the site first with start-astitva.bat).\n`);
  process.exit(0);
} catch (e) {
  console.error(`\nThat didn't work: ${e.why || e.message}\n`);
  process.exit(1);
}
