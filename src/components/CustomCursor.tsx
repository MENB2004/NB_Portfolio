import { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

/** Follower ring. Grows over links/buttons, shows a label over [data-cursor="..."]. */
export default function CustomCursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.4 });
  const [label, setLabel] = useState('');
  const [hover, setHover] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine || reduce) { setEnabled(false); return; }
    setEnabled(true);

    const move = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const target = e.target instanceof Element ? e.target : null;
      const el = target?.closest<HTMLElement>('[data-cursor], a, button, input, textarea') ?? null;
      setLabel(el?.dataset.cursor ?? '');
      setHover(!!el);
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, [x, y, reduce]);

  if (!enabled) return null;

  const size = label ? 84 : hover ? 56 : 24;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[100] flex items-center justify-center rounded-full text-xs font-medium uppercase tracking-widest"
      style={{
        x: sx,
        y: sy,
        translateX: '-50%',
        translateY: '-50%',
        border: '2px solid #D7E2EA',
        background: label ? '#D7E2EA' : 'transparent',
        color: '#0C0C0C',
        mixBlendMode: label ? 'normal' : 'difference',
      }}
      animate={{ width: size, height: size }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
    >
      {label}
    </motion.div>
  );
}
