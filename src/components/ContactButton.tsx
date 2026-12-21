import { ArrowUpRight } from 'lucide-react';
import { emitAvatarMood } from '../portrait/avatarEvents';

export default function ContactButton() {
  return (
    <a
      href="#contact"
      className="contact-btn primary-action"
      onPointerEnter={() => emitAvatarMood('warm')}
      onPointerLeave={() => emitAvatarMood('idle')}
      onFocus={() => emitAvatarMood('warm')}
      onBlur={() => emitAvatarMood('idle')}
    >
      Contact me <ArrowUpRight size={17} aria-hidden="true" />
    </a>
  );
}
