import { useEffect, useRef } from 'react';
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

export default function FloatingObject({ asset }: { asset: 'brick' | 'sculpture' }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref);
  const reduced = useReducedMotion();
  const pointer = useMotionValue(0);
  const x = useSpring(pointer, { stiffness: 80, damping: 21 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [9, -9]);

  useEffect(() => {
    if (reduced || !visible) return;
    const move = (event: PointerEvent) => pointer.set((event.clientX / window.innerWidth - .5) * 12);
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [pointer, reduced, visible]);

  return <span ref={ref} className={'story-object story-object-' + asset} aria-hidden="true">
    <motion.span style={{ x: reduced ? 0 : x, y: reduced ? 0 : y }}>
      <img src={'/decor/' + asset + '.webp'} width={asset === 'brick' ? 378 : 420} height={asset === 'brick' ? 460 : 446}
        alt="" loading="lazy" decoding="async" style={{ animationPlayState: visible && !reduced ? 'running' : 'paused' }} />
    </motion.span>
  </span>;
}
