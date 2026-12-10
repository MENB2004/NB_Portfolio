import { useEffect, useRef } from 'react';
import FadeIn from './FadeIn';
import { startPortrait } from '../portrait/engine';

export default function LivingPortrait() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLImageElement>(null);

  useEffect(() => startPortrait(wrap.current!, canvas.current!, fallback.current!), []);

  return (
    <div className="hero-portrait-wrap" ref={wrap}>
      <FadeIn delay={0.6} y={30} className="hero-portrait-inner">
        <img ref={fallback} src="/portrait/rest.png" alt="Portrait of Nived B" />
        <canvas ref={canvas} id="faceGl" aria-hidden="true" />
      </FadeIn>
    </div>
  );
}
