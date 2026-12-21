import { createContactMiddleware } from '../server/contact.mjs';

const DEFAULT_RECIPIENT = 'nb2004416@gmail.com';
const DEFAULT_FROM = 'Portfolio Contact <onboarding@resend.dev>';

function deliveryError(clientMessage, statusCode = 503) {
  const err = new Error(clientMessage);
  err.statusCode = statusCode;
  err.clientMessage = clientMessage;
  return err;
}

async function deliverViaResend(entry, apiKey) {
  const to = (process.env.CONTACT_TO_EMAIL || DEFAULT_RECIPIENT).trim();
  const from = (process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM).trim();
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: entry.email,
      subject: `Portfolio inquiry from ${entry.name}`,
      text: [
        `Name: ${entry.name}`,
        `Email: ${entry.email}`,
        `Received: ${entry.receivedAt}`,
        '',
        entry.message,
      ].join('\n'),
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw deliveryError('Email delivery service rejected the request. Please email directly.');
  }
}

async function deliverViaWeb3Forms(entry, accessKey) {
  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      access_key: accessKey,
      subject: `Portfolio inquiry from ${entry.name}`,
      from_name: entry.name,
      email: entry.email,
      message: entry.message,
    }),
    signal: AbortSignal.timeout(10000),
  });
  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    throw deliveryError('Form forwarding service failed. Please email directly.');
  }
}

async function deliverViaWebhook(entry, webhookUrl) {
  const headers = { 'Content-Type': 'application/json' };
  const secret = process.env.CONTACT_WEBHOOK_SECRET?.trim();
  if (secret) headers.Authorization = `Bearer ${secret}`;
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({ source: 'nived-portfolio', ...entry }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw deliveryError('Contact webhook failed. Please try again or email directly.');
  }
}

async function deliverServerlessContact(entry) {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) return deliverViaResend(entry, resendKey);

  const web3FormsKey = process.env.WEB3FORMS_ACCESS_KEY?.trim();
  if (web3FormsKey) return deliverViaWeb3Forms(entry, web3FormsKey);

  const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
  if (webhookUrl) return deliverViaWebhook(entry, webhookUrl);

  throw deliveryError(
    `Serverless contact delivery is not configured yet. Reach out via ${process.env.CONTACT_TO_EMAIL || DEFAULT_RECIPIENT}.`,
  );
}

const serverlessContactMiddleware = createContactMiddleware(deliverServerlessContact);

export default function handler(request, response) {
  return serverlessContactMiddleware(request, response, () => response.writeHead(404).end());
}
