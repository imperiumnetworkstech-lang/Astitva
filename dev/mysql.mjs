// Starting ASTITVA's own MySQL on this computer.
import { spawn } from "node:child_process";
import net from "node:net";

export function portOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const s = net.connect(port, host);
    s.once("connect", () => { s.destroy(); resolve(true); });
    s.once("error", () => resolve(false));
  });
}
export async function waitForPort(port, seconds = 40) {
  for (let i = 0; i < seconds * 2; i++) {
    if (await portOpen(port)) return;
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`MySQL didn't start on port ${port}. Its log is the .err file in the astitva-mysql folder.`);
}
// Keeps running after this window closes, like XAMPP's MySQL does.
export function startMysql(bin, data) {
  spawn(`${bin}/mysqld.exe`, [`--defaults-file=${data}/my.ini`], { detached: true, stdio: "ignore", windowsHide: true }).unref();
}
