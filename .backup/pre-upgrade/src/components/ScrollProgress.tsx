import { motion, useScroll, useSpring } from 'framer-motion';

export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return (
    <motion.div
      aria-hidden
      className="fixed left-0 right-0 top-0 z-[80] h-[3px] origin-left"
      style={{
        scaleX,
        background: 'linear-gradient(90deg, #B600A8, #7621B0, #BE4C00)',
      }}
    />
  );
}
