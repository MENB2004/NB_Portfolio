import { useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { profile } from '../data/portfolio';

export type ContactFormActivity = 'idle' | 'typing' | 'sending' | 'success' | 'error';

interface ContactFormProps {
  onActivity?: (activity: ContactFormActivity) => void;
}

export default function ContactForm({ onActivity }: ContactFormProps) {
  const [state, setState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const busy = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const payload = Object.fromEntries(['name', 'email', 'message'].map(key => [key, String(fields.get(key) ?? '').trim()]));
    if (payload.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) || payload.message.length < 10) {
      setError('Enter your name, a valid email address, and a message of at least 10 characters.');
      setState('error');
      onActivity?.('error');
      return;
    }
    busy.current = true;
    setState('sending');
    onActivity?.('sending');
    try {
      const response = await fetch(profile.contactEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 422 || response.status === 429 || response.status === 503) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        const fallback =
          response.status === 422
            ? 'Check your name, email address and message.'
            : response.status === 429
              ? 'Please wait a few minutes before sending another message.'
              : 'The message service is currently unavailable. Please use the email link directly.';
        setError(body?.error || fallback);
        setState('error');
        onActivity?.('error');
        return;
      }
      if (!response.ok || !(await response.json()).received) throw new Error('Delivery failed');
      form.reset();
      setState('success');
      onActivity?.('success');
    } catch {
      setError('Your message could not be delivered. Try again or use the email link.');
      setState('error');
      onActivity?.('error');
    } finally {
      busy.current = false;
    }
  }

  return (
    <form
      className="contact-form"
      aria-busy={state === 'sending'}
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
        <label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={100} disabled={state === 'sending'} /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} disabled={state === 'sending'} /></label>
      </div>
      <label>Message<textarea name="message" rows={4} required minLength={10} maxLength={4000} disabled={state === 'sending'} /></label>
      <button className="primary-action" type="submit" disabled={state === 'sending'}>
        {state === 'sending' ? 'Sending…' : 'Send message'} <ArrowUpRight size={17} />
      </button>
      <div aria-live="polite" role="status" className="form-status">
        {state === 'success' && <span><Check size={16} /> Your message has been received.</span>}
        {state === 'error' && <span className="form-error">{error}</span>}
      </div>
    </form>
  );
}
