import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { storyChapters } from '../data/story';

export default function ChapterIndicator() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const starts = storyChapters.map(chapter => document.getElementById(chapter.targetId));
    const rail = document.querySelector('.chapter-rail');
    let frame = 0;
    function measure() {
      frame = 0;
      const edge = (rail?.getBoundingClientRect().bottom ?? 0) + Math.min(innerHeight * .15, 110);
      let index = 0;
      starts.forEach((element, i) => {
        if (element && element.getBoundingClientRect().top <= edge) index = i;
      });
      if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2) index = starts.length - 1;
      setActive(index);
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return <nav className="chapter-rail" aria-label="Story chapters">
    <ol className="chapter-rail-list frame">
      {storyChapters.map((chapter, i) => <li key={chapter.targetId}>
        <a href={'#' + chapter.targetId} className="chapter-rail-btn"
          aria-label={'Chapter ' + chapter.number + ' · ' + chapter.label}
          aria-current={active === i ? 'step' : undefined}>
          <span className="chapter-rail-num">{chapter.number}</span>
          <span className="chapter-rail-label">{chapter.label}</span>
          {active === i && <motion.span className="chapter-rail-mark" aria-hidden="true"
            layoutId={reduced ? undefined : 'reading-chapter'} transition={{ duration: reduced ? 0 : .26 }} />}
        </a>
      </li>)}
    </ol>
  </nav>;
}
