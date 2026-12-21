import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import contactHandler from '../api/contact.js';
import { createContactMiddleware } from '../server/contact.mjs';
import { githubMiddleware } from '../server/github.mjs';

function makeResponse() {
  const res = {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
      return this;
    },
    writeHead(status, headers = {}) {
      this.statusCode = status;
      for (const [k, v] of Object.entries(headers)) {
        this.headers[k.toLowerCase()] = v;
      }
      return this;
    },
    end(chunk = '') {
      this.body += chunk;
    },
  };
  return res;
}

test('createContactMiddleware validates input, supports Vercel pre-parsed body, and delivers once', async () => {
  const delivered = [];
  const middleware = createContactMiddleware(async entry => {
    delivered.push(entry);
  });

  // 1. Pre-parsed Vercel JSON body
  const okRes = makeResponse();
  let nextCalled = false;
  await middleware(
    {
      url: '/api/contact?via=vercel',
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: { name: 'Nived Test', email: 'test@example.com', message: 'Hello from a serverless test payload.' },
      socket: { remoteAddress: '10.0.0.1' },
    },
    okRes,
    () => { nextCalled = true; },
  );
  assert.equal(nextCalled, false);
  assert.equal(okRes.statusCode, 201);
  assert.deepEqual(JSON.parse(okRes.body), { received: true });
  assert.equal(delivered.length, 1);
  assert.equal(delivered[0].name, 'Nived Test');

  // 2. Invalid field payload from raw stream -> 422
  const badRes = makeResponse();
  const streamReq = Object.assign(
    Readable.from([Buffer.from(JSON.stringify({ name: 'A', email: 'bad', message: 'short' }))]),
    {
      url: '/api/contact/',
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      socket: { remoteAddress: '10.0.0.2' },
    },
  );
  await middleware(streamReq, badRes, () => {});
  assert.equal(badRes.statusCode, 422);
});

test('api/contact.js handles missing delivery env safely with 503 and rejects GET with 405', async () => {
  const prevResend = process.env.RESEND_API_KEY;
  const prevWeb3 = process.env.WEB3FORMS_ACCESS_KEY;
  const prevWebhook = process.env.CONTACT_WEBHOOK_URL;
  delete process.env.RESEND_API_KEY;
  delete process.env.WEB3FORMS_ACCESS_KEY;
  delete process.env.CONTACT_WEBHOOK_URL;

  try {
    const getRes = makeResponse();
    await contactHandler({ url: '/api/contact', method: 'GET', headers: {} }, getRes);
    assert.equal(getRes.statusCode, 405);

    const postRes = makeResponse();
    await contactHandler(
      {
        url: '/api/contact',
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: { name: 'Visitor Name', email: 'visitor@example.com', message: 'Checking serverless configuration fallback.' },
        socket: { remoteAddress: '10.0.0.3' },
      },
      postRes,
    );
    assert.equal(postRes.statusCode, 503);
    assert.match(JSON.parse(postRes.body).error, /not configured/i);
  } finally {
    if (prevResend !== undefined) process.env.RESEND_API_KEY = prevResend;
    if (prevWeb3 !== undefined) process.env.WEB3FORMS_ACCESS_KEY = prevWeb3;
    if (prevWebhook !== undefined) process.env.CONTACT_WEBHOOK_URL = prevWebhook;
  }
});

test('githubMiddleware sets CDN s-maxage on HEAD /api/github', async () => {
  const res = makeResponse();
  await githubMiddleware({ url: '/api/github', method: 'HEAD', headers: {} }, res, () => {});
  assert.equal(res.statusCode, 200);
  assert.match(res.headers['cache-control'], /s-maxage=1200/);
});
