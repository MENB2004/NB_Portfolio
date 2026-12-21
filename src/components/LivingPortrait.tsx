import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { profile } from '../data/portfolio';
import FadeIn from './FadeIn';
import { startPortrait } from '../portrait/engine';

export default function LivingPortrait() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLImageElement>(null);
  const fly = useRef<SVGSVGElement>(null);
  const hand = useRef<SVGSVGElement>(null);
  const [failed, setFailed] = useState(false);

  const reduced = useReducedMotion();
  useEffect(() => {
    if (
      !reduced &&
      !failed &&
      wrap.current &&
      canvas.current &&
      fallback.current &&
      fly.current &&
      hand.current
    ) {
      return startPortrait({
        wrap: wrap.current,
        canvas: canvas.current,
        fallback: fallback.current,
        fly: fly.current,
        hand: hand.current,
      });
    }
  }, [reduced, failed]);

  return (
    <div
      className="hero-portrait-wrap"
      id="magnetWrap"
      ref={wrap}
      role="img"
      aria-label={`Interactive portrait of ${profile.name}. Click, drag, or tap to interact.`}
    >
      <FadeIn delay={0.18} y={12} duration={0.55} className="hero-portrait-inner" >
        <span className="portrait-ambient-aura" aria-hidden="true" />
        {failed ? (
          <div className="portrait-fallback" aria-hidden="true">{profile.initials}</div>
        ) : (
          <>
            <img
              ref={fallback}
              id="faceFallback"
              src="/portrait/rest.png"
              width={1280}
              height={1280}
              alt=""
              draggable={false}
              decoding="async"
              onError={() => setFailed(true)}
            />
            <canvas ref={canvas} id="faceGl" aria-hidden="true" />
            <div id="faceProps" aria-hidden="true">
              <svg ref={fly} id="faceFly" viewBox="0 0 32 32">
                <path className="wing" d="M15 15C12 9.500 4.500 8.500 2 13c2.500 4.500 10 4.500 13 2z" />
                <path className="wing r" d="M17 15c3-5.500 10.500-6.500 13-2-2.500 4.500-10 4.500-13 2z" />
                <ellipse cx="16" cy="19.500" rx="4" ry="6.500" />
                <circle cx="16" cy="11.500" r="3.300" />
              </svg>
              <svg ref={hand} id="faceHand" viewBox="0 0 32 32">
                <path
                  className="open"
                  d="M10.500 16.500V8.200a1.800 1.800 0 0 1 3.600 0V14v-8a1.800 1.800 0 0 1 3.600 0V14 7a1.800 1.800 0 0 1 3.600 0v8-5a1.800 1.800 0 0 1 3.600 0v10.500c0 5-3.400 8.500-8.400 8.500-3.600 0-5.700-1.600-7.600-4.600l-3.500-5.600c-.6-1 .1-2.200 1.200-2.400 1-.2 1.900.2 2.600 1z"
                />
                <path
                  className="grab"
                  d="M10.500 17v-3.300a1.800 1.800 0 0 1 3.600 0V14v-1.800a1.800 1.800 0 0 1 3.600 0V14v-1.300a1.800 1.800 0 0 1 3.600 0V14v-.3a1.800 1.800 0 0 1 3.600 0v6.800c0 5-3.400 8.500-8.400 8.500-3.600 0-5.700-1.600-7.600-4.600l-2.300-3.700c-.6-1 .1-2.200 1.200-2.400 1-.2 1.900.2 2.700 1z"
                />
              </svg>
            </div>
          </>
        )}
      </FadeIn>
    </div>
  );
}
