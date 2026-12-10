import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const limitBytes = 24 * 1024;
const interval = 10 * 60 * 1000;
const counts = new Map();
let nextReset = Date.now() + interval;

function reply(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
}

export async function contactMiddleware(request, response, next) {
  if (request.url?.split('?')[0] !== '/api/contact') return next();
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return reply(response, 405, { error: 'Use POST.' });
  }
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') return reply(response, 415, { error: 'Expected JSON.' });
  if (Number(request.headers['content-length']) > limitBytes) return reply(response, 413, { error: 'Message too large.' });
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size > limitBytes) return reply(response, 413, { error: 'Message too large.' });
      chunks.push(chunk);
    }
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { return reply(response, 400, { error: 'Invalid JSON.' }); }
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (name.length < 2 || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10 || message.length > 4000) {
      return reply(response, 422, { error: 'Check the name, email address and message.' });
    }

    const now = Date.now();
    if (now >= nextReset) { counts.clear(); nextReset = now + interval; }
    const address = request.socket.remoteAddress ?? 'local';
    const count = counts.get(address) ?? 0;
    if (count >= 8) {
      response.setHeader('Retry-After', String(Math.ceil((nextReset - now) / 1000)));
      return reply(response, 429, { error: 'Please try again later.' });
    }
    counts.set(address, count + 1);
    const inbox = process.env.PORTFOLIO_INBOX_DIR || join(homedir(), '.nived-portfolio', 'inbox');
    const entry = { receivedAt: new Date(now).toISOString(), name, email, message };
    await mkdir(inbox, { recursive: true, mode: 0o700 });
    await writeFile(join(inbox, String(now) + '-' + randomUUID() + '.json'), JSON.stringify(entry, null, 2), { flag: 'wx', mode: 0o600 });
    return reply(response, 201, { received: true });
  } catch {
    return reply(response, 503, { error: 'The inbox is temporarily unavailable.' });
  }
}
