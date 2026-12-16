import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { fileURLToPath } from 'url';
import { initDb, getDb } from './lib/db.mjs';
import { handleRequest } from './lib/routes.mjs';
import { authorizePrivateRequest, privateAuthEnabled, requestPrivateLogin } from './lib/private-auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.COREAD_PORT || '3000');
const DB_PATH = process.env.COREAD_DB || path.join(process.cwd(), 'data', 'coread.db');
const NOTIFY_CMD = process.env.COREAD_NOTIFY_CMD || '';
const NOTIFY_FROM = process.env.COREAD_NOTIFY_FROM || 'human';
function notifyComment({ book_id, from_who, content }) {
  if (!NOTIFY_CMD || (NOTIFY_FROM !== '*' && from_who !== NOTIFY_FROM)) return;
  let title = `book#${book_id}`;
  try { const db = getDb(true); title = db.prepare('SELECT title FROM books WHERE id = ?').get(book_id)?.title || title; db.close(); } catch {}
  execFile('/bin/sh', ['-c', NOTIFY_CMD], { timeout: 15000, env: { ...process.env, COREAD_BOOK_ID: String(book_id), COREAD_BOOK_TITLE: title, COREAD_FROM: from_who, COREAD_COMMENT: content || '' } }, err => { if (err) console.error('notify cmd error:', err.message); });
}
initDb(DB_PATH);
const MIME = { '.html':'text/html', '.js':'application/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.ico':'image/x-icon', '.woff2':'font/woff2' };
const server = http.createServer(async (req, res) => {
  if (!authorizePrivateRequest(req)) { requestPrivateLogin(res); return; }
  const handled = await handleRequest(req, res, { port: PORT, onComment: notifyComment });
  if (handled) return;
  const publicDir = path.join(__dirname, 'public');
  let urlPath;
  try { urlPath = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); res.end('Bad request'); return; }
  let filePath = path.join(publicDir, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(publicDir + path.sep)) { res.writeHead(404); res.end('Not found'); return; }
  if (!fs.existsSync(filePath) && !path.extname(filePath)) filePath = path.join(publicDir, 'index.html');
  try { const data = fs.readFileSync(filePath); const ext = path.extname(filePath).toLowerCase(); const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' }; if (ext === '.html') headers['Cache-Control'] = 'no-cache'; res.writeHead(200, headers); res.end(data); }
  catch { res.writeHead(404); res.end('Not found'); }
});
server.listen(PORT, process.env.COREAD_HOST || '0.0.0.0', () => {
  console.log(`\n  📖 並頁 running at http://localhost:${PORT}`);
  console.log(`  📂 Database: ${DB_PATH}`);
  console.log(`  🔐 Private login: ${privateAuthEnabled() ? 'enabled' : 'disabled (local development only)'}\n`);
});
