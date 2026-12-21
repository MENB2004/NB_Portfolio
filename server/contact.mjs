import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const LIMIT_BYTES = 24 * 1024;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 8;

const counts = new Map();
let nextReset = Date.now() + RATE_WINDOW_MS;

function reply(response, status, data) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(data));
}

function getClientKey(request) {
  const forwarded = request.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return request.socket?.remoteAddress ?? 'local';
}

async function readJsonPayload(request) {
  // Vercel's Node runtime may pre-parse request.body before invoking handlers.
  if (request.body !== undefined) {
    if (typeof request.body === 'string') {
      if (Buffer.byteLength(request.body, 'utf8') > LIMIT_BYTES) {
        return { errorStatus: 413, errorMessage: 'Message too large.' };
      }
      try {
        return { body: JSON.parse(request.body) };
      } catch {
        return { errorStatus: 400, errorMessage: 'Invalid JSON.' };
      }
    }
    if (Buffer.isBuffer(request.body)) {
      if (request.body.length > LIMIT_BYTES) {
        return { errorStatus: 413, errorMessage: 'Message too large.' };
      }
      try {
        return { body: JSON.parse(request.body.toString('utf8')) };
      } catch {
        return { errorStatus: 400, errorMessage: 'Invalid JSON.' };
      }
    }
    if (typeof request.body === 'object' && request.body !== null) {
      if (Buffer.byteLength(JSON.stringify(request.body), 'utf8') > LIMIT_BYTES) {
        return { errorStatus: 413, errorMessage: 'Message too large.' };
      }
      return { body: request.body };
    }
    return { errorStatus: 400, errorMessage: 'Invalid JSON.' };
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > LIMIT_BYTES) {
      return { errorStatus: 413, errorMessage: 'Message too large.' };
    }
    chunks.push(chunk);
  }
  try {
    return { body: JSON.parse(Buffer.concat(chunks).toString('utf8')) };
  } catch {
    return { errorStatus: 400, errorMessage: 'Invalid JSON.' };
  }
}

function validateContactEntry(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';

  if (
    name.length < 2 ||
    name.length > 100 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    message.length < 10 ||
    message.length > 4000
  ) {
    return null;
  }
  return { name, email, message };
}

async function writeLocalInbox(entry, now) {
  const inbox = process.env.PORTFOLIO_INBOX_DIR || join(homedir(), '.nived-portfolio', 'inbox');
  await mkdir(inbox, { recursive: true, mode: 0o700 });
  await writeFile(
    join(inbox, `${now}-${randomUUID()}.json`),
    JSON.stringify(entry, null, 2),
    { flag: 'wx', mode: 0o600 },
  );
}

export function createContactMiddleware(deliver) {
  return async function contactHandler(request, response, next) {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname.replace(/\/+$/, '') || '/';
    if (pathname !== '/api/contact') return next();
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      return reply(response, 405, { error: 'Use POST.' });
    }
    const contentType = request.headers['content-type']?.split(';')[0]?.trim().toLowerCase();
    if (contentType !== 'application/json') {
      return reply(response, 415, { error: 'Expected JSON.' });
    }
    if (Number(request.headers['content-length']) > LIMIT_BYTES) {
      return reply(response, 413, { error: 'Message too large.' });
    }

    try {
      const parsed = await readJsonPayload(request);
      if (parsed.errorStatus) {
        return reply(response, parsed.errorStatus, { error: parsed.errorMessage });
      }

      const valid = validateContactEntry(parsed.body);
      if (!valid) {
        return reply(response, 422, { error: 'Check the name, email address and message.' });
      }

      const now = Date.now();
      if (now >= nextReset) {
        counts.clear();
        nextReset = now + RATE_WINDOW_MS;
      }
      const clientKey = getClientKey(request);
      const count = counts.get(clientKey) ?? 0;
      if (count >= RATE_MAX_REQUESTS) {
        response.setHeader('Retry-After', String(Math.ceil((nextReset - now) / 1000)));
        return reply(response, 429, { error: 'Please try again later.' });
      }
      counts.set(clientKey, count + 1);

      const entry = { receivedAt: new Date(now).toISOString(), ...valid };
      await deliver(entry, now);
      return reply(response, 201, { received: true });
    } catch (err) {
      const status = Number.isInteger(err?.statusCode) ? err.statusCode : 503;
      const clientMessage =
        typeof err?.clientMessage === 'string' && err.clientMessage
          ? err.clientMessage
          : 'The inbox is temporarily unavailable.';
      return reply(response, status, { error: clientMessage });
    }
  };
}

export const contactMiddleware = createContactMiddleware(writeLocalInbox);
