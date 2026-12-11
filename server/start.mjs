import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';
import { contactMiddleware } from './contact.mjs';
import { githubMiddleware } from './github.mjs';

const root = fileURLToPath(new URL('../dist', import.meta.url));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.txt': 'text/plain' };
await stat(resolve(root, 'index.html'));

async function serve(request, response) {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
  let path;
  try { path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end(); return; }
  let file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
  if (!file.startsWith(root + sep) || path.includes('\0')) { response.writeHead(404).end(); return; }
  let status = path === '/404.html' ? 404 : 200;
  if (!(await stat(file).catch(() => null))?.isFile()) { file = resolve(root, '404.html'); status = 404; }
  const type = mime[extname(file)] || 'application/octet-stream';
  response.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': path.startsWith('/assets/') && status === 200 ? 'public, max-age=31536000, immutable' : 'no-cache' });
  if (request.method === 'HEAD') response.end();
  else createReadStream(file).on('error', () => response.destroy()).pipe(response);
}

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
createServer((req, res) => {
  contactMiddleware(req, res, () => githubMiddleware(req, res, () => serve(req, res))).catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
}).listen(port, host, () => console.log('Portfolio available at http://' + host + ':' + port));
