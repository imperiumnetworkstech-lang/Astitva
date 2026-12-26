// The website's one API address, /api. On Vercel this file is the function; on your own
// computer dev/start.mjs calls the same code. What it can do is listed in _lib/router.mjs.
export { handle as POST } from "./_lib/router.mjs";
