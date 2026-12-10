import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
export default function AnimatedText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'center 0.64'] });
  const opacity = useTransform(scrollYProgress, [0, 1], [0.68, 1]);
  const reduced = useReducedMotion();
  return <motion.p ref={ref} style={{ opacity: reduced ? 1 : opacity }}>{text}</motion.p>;
}
