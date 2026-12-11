import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { profile } from '../data/portfolio';
import FadeIn from './FadeIn';
import { startPortrait } from '../portrait/engine';

export default function LivingPortrait() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  const reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced && !failed && wrap.current && canvas.current && fallback.current) {
      return startPortrait(wrap.current, canvas.current, fallback.current);
    }
  }, [reduced, failed]);

  return (
    <div className="hero-portrait-wrap" ref={wrap} role="img" aria-label={'Portrait of ' + profile.name}>
      <FadeIn delay={0.6} y={30} className="hero-portrait-inner">
        {failed ? (
          <div className="portrait-fallback" aria-hidden="true">{profile.initials}</div>
        ) : (
          <>
            <img
              ref={fallback}
              src="/portrait/rest.png"
              width={1280}
              height={1280}
              alt=""
              draggable={false}
              decoding="async"
              onError={() => setFailed(true)}
            />
            <canvas ref={canvas} id="faceGl" aria-hidden="true" />
          </>
        )}
      </FadeIn>
    </div>
  );
}
