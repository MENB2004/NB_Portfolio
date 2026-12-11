import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Download, Github, Instagram, Linkedin } from 'lucide-react';
import ContactForm from '../components/ContactForm';
import FadeIn from '../components/FadeIn';
import { profile } from '../data/portfolio';

const socials = [
  { label: 'GitHub', href: profile.github, Icon: Github },
  { label: 'LinkedIn', href: profile.linkedin, Icon: Linkedin },
  { label: 'Instagram', href: profile.instagram, Icon: Instagram },
];

export default function ContactSection() {
  const [copy, setCopy] = useState('');
  async function copyEmail() {
    try { await navigator.clipboard.writeText(profile.email); setCopy('Email copied'); }
    catch { setCopy('Select the email address to copy it.'); }
  }
  return <section id="contact" aria-labelledby="contact-title" className="contact-section section-space">
    <div className="frame">
      <FadeIn><h2 id="contact-title" className="contact-heading">Let's build something <em>secure</em> and <em>meaningful</em>.</h2></FadeIn>
      <div className="contact-layout"><div>
        <p className="body-copy">Have an interesting idea, collaboration or opportunity? Let's connect and create something meaningful.</p>
        {profile.email && <div className="email-line"><a href={'mailto:' + profile.email}>{profile.email}</a>
          <button type="button" aria-label="Copy email address" onClick={copyEmail}>{copy === 'Email copied' ? <Check size={18} /> : <Copy size={17} />}</button></div>}
        <p className="copy-status" role="status">{copy}</p>
        <div className="social-links">
          {socials.map(({ label, href, Icon }) => href && <a key={label} href={href} target="_blank" rel="noreferrer"><Icon size={17} />{label}<ArrowUpRight size={13} /></a>)}
          {profile.resumePdf && <a href={profile.resumePdf} download="Nived_B_Resume.pdf"><Download size={17} aria-hidden="true" /> Download résumé</a>}
        </div>
      </div><ContactForm /></div>
    </div>
  </section>;
}
