import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';

export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const reduced = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      className="fixed left-0 right-0 top-0 z-[80] h-[3px] origin-left"
      style={{
        scaleX: reduced ? scrollYProgress : scaleX,
        background: 'linear-gradient(90deg, #7b4eac, #b798ff, #e0d0ff)',
      }}
    />
  );
}
