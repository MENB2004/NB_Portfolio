import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { profile } from '../data/portfolio';

export type ContactFormActivity = 'idle' | 'typing' | 'sending' | 'success' | 'error';

interface ContactFormProps {
  onActivity?: (activity: ContactFormActivity) => void;
}

const RECEIVER_EMAIL = profile.email || 'nb2004416@gmail.com';

function buildComposeLinks(name: string, email: string, message: string) {
  const subject = `Portfolio message from ${name}`;
  const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
  const encSubject = encodeURIComponent(subject);
  const encBody = encodeURIComponent(body);
  return {
    mailtoUrl: `mailto:${RECEIVER_EMAIL}?subject=${encSubject}&body=${encBody}`,
    gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(RECEIVER_EMAIL)}&su=${encSubject}&body=${encBody}`,
  };
}

export default function ContactForm({ onActivity }: ContactFormProps) {
  const [state, setState] = useState<'idle' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [gmailLink, setGmailLink] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get('name') ?? '').trim();
    const email = String(fields.get('email') ?? '').trim();
    const message = String(fields.get('message') ?? '').trim();

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
      setError('Enter your name, a valid email address, and a message of at least 10 characters.');
      setState('error');
      setGmailLink('');
      onActivity?.('error');
      return;
    }

    const { mailtoUrl, gmailUrl } = buildComposeLinks(name, email, message);
    setError('');
    setGmailLink(gmailUrl);
    setState('success');
    onActivity?.('success');

    // Open the visitor's default email app (Gmail app on mobile, Mail/Outlook/Gmail handler on desktop)
    const link = document.createElement('a');
    link.href = mailtoUrl;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return (
    <form
      className="contact-form"
      onSubmit={submit}
      onFocus={() => onActivity?.('typing')}
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null) && state === 'idle') {
          onActivity?.('idle');
        }
      }}
      onChange={() => {
        if (state === 'error' || state === 'success') setState('idle');
        onActivity?.('typing');
      }}
    >
      <div className="form-pair">
        <label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      </div>
      <label>Message<textarea name="message" rows={4} required minLength={10} maxLength={4000} /></label>
      <button className="primary-action" type="submit">
        Send message <ArrowUpRight size={17} />
      </button>
      <div aria-live="polite" role="status" className="form-status">
        {state === 'success' && (
          <span>
            <Check size={16} /> Opening your email app to {RECEIVER_EMAIL}.{' '}
            {gmailLink && (
              <a
                href={gmailLink}
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'underline', textUnderlineOffset: '3px', color: 'inherit' }}
              >
                Open in Gmail
              </a>
            )}
          </span>
        )}
        {state === 'error' && <span className="form-error">{error}</span>}
      </div>
    </form>
  );
}
