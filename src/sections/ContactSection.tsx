import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Check, Copy, Download, Github, Instagram, Linkedin, Sparkles } from 'lucide-react';
import ContactForm, { type ContactFormActivity } from '../components/ContactForm';
import FadeIn from '../components/FadeIn';
import { profile } from '../data/portfolio';
import { emitAvatarMood } from '../portrait/avatarEvents';

const socials = [
  { label: 'GitHub', href: profile.github, Icon: Github },
  { label: 'LinkedIn', href: profile.linkedin, Icon: Linkedin },
  { label: 'Instagram', href: profile.instagram, Icon: Instagram },
];

export default function ContactSection() {
  const [copy, setCopy] = useState('');
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [formActivity, setFormActivity] = useState<ContactFormActivity>('idle');
  const reduced = useReducedMotion();

  const avatarActive = hovered || focused || formActivity === 'sending' || formActivity === 'success';
  const companionNote =
    formActivity === 'success'
      ? 'Opening your email app — thanks for reaching out!'
      : formActivity === 'sending'
        ? 'Sending your message…'
        : formActivity === 'error'
          ? 'Delivery hit a snag — you can also email directly below.'
          : formActivity === 'typing'
            ? 'Listening — send whenever you are ready.'
            : copy === 'Email copied'
              ? 'Email copied to your clipboard.'
              : 'Open to projects in software, AI and security.';

  useEffect(() => {
    emitAvatarMood(avatarActive ? 'warm' : 'idle');
  }, [avatarActive]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopy('Email copied');
    } catch {
      setCopy('Select the email address to copy it.');
    }
  }

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="contact-section section-space"
      data-chapter="05"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => setFocused(event.currentTarget.contains(event.relatedTarget))}
    >
      <div className="frame">
        <div className="contact-header">
          <FadeIn>
            <p className="chapter-eyebrow contact-chapter-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              <span>Chapter 05 · What&apos;s Next?</span>
            </p>
            <h2 id="contact-title" className="contact-heading">
              The story is <em>still being written</em>.
            </h2>
          </FadeIn>
        </div>

        <div className="contact-layout">
          <FadeIn y={16}>
            <p className="contact-lead">Have an interesting idea? Let&apos;s build something.</p>

            <div className="contact-companion" data-active={avatarActive || undefined} data-mood={formActivity === 'success' ? 'success' : undefined}>
              <motion.div
                className="contact-companion-avatar"
                animate={
                  reduced
                    ? undefined
                    : formActivity === 'success'
                      ? { scale: 1.06, rotate: -3, y: -1 }
                      : avatarActive
                        ? { scale: 1.05, rotate: 2.5, y: -2 }
                        : { scale: 1, rotate: 0, y: 0 }
                }
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              >
                <img
                  src="/portrait/rest.png"
                  width={128}
                  height={128}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                />
              </motion.div>
              <div className="contact-companion-copy">
                <span className="small-label">{profile.name}</span>
                <p>{companionNote}</p>
              </div>
            </div>

            {profile.email && (
              <div className="email-line">
                <a href={'mailto:' + profile.email}>{profile.email}</a>
                <button type="button" aria-label="Copy email address" onClick={copyEmail}>
                  {copy === 'Email copied' ? <Check size={18} /> : <Copy size={17} />}
                </button>
              </div>
            )}
            <p className="copy-status" role="status">{copy}</p>

            <div className="social-links">
              {socials.map(({ label, href, Icon }) =>
                href ? (
                  <a key={label} href={href} target="_blank" rel="noreferrer">
                    <Icon size={17} />
                    {label}
                    <ArrowUpRight size={13} />
                  </a>
                ) : null,
              )}
              {profile.resumePdf && (
                <a href={profile.resumePdf} download="Nived_B_Resume.pdf">
                  <Download size={17} aria-hidden="true" /> Download résumé
                </a>
              )}
            </div>
          </FadeIn>

          <FadeIn delay={0.08} y={16}>
            <ContactForm onActivity={setFormActivity} />
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
