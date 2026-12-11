import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { canAdvance, gameIds, games, type GameId } from './catalog';
import { readProgress } from './progress';
import GamePreview from './GamePreview';
import './arcade.css';

const ArcadePlayer = lazy(() => import('./ArcadePlayer'));

function readLibrary() {
  return gameIds.map(id => {
    const { best, round } = readProgress(id);
    const saved = round as { id?: string; level?: number; result?: string } | null;
    let action = 'Play';
    if (saved?.id === id && typeof saved.result === 'string') {
      if (saved.result === '') action = 'Resume';
      else if (canAdvance({ id, result: saved.result, level: saved.level })) action = 'Next level';
    }
    return { id, best, action };
  });
}

interface Props {
  selected: GameId | null;
  onSelect: (id: GameId | null) => void;
}

export default function ArcadeRoom({ selected, onSelect }: Props) {
  const [library, setLibrary] = useState(readLibrary);
  const dialog = useRef<HTMLDialogElement>(null);
  const cards = useRef<Partial<Record<GameId, HTMLButtonElement | null>>>({});
  const lastGame = useRef<GameId | null>(null);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (selected) {
      lastGame.current = selected;
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
      if (lastGame.current && !document.querySelector('dialog[open]')) cards.current[lastGame.current]?.focus({ preventScroll: true });
    }
  }, [selected]);

  useEffect(() => {
    if (selected) return;
    const refresh = () => setLibrary(readLibrary());
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [selected]);

  return <section id="games" className="games-section section-space" aria-labelledby="games-title">
    <div className="frame">
      <header className="games-heading">
        <h2 id="games-title" className="display-heading hero-heading" tabIndex={-1}>Arcade</h2>
        <p>Choose a game to play. Your progress and personal bests save on this device.</p>
      </header>
      <div className="arc-library">
        {library.map(({ id, best, action }) => <button key={id} type="button" className={'arc-card cover-' + id}
          ref={el => { cards.current[id] = el; }} aria-haspopup="dialog"
          aria-label={action === 'Next level' ? games[id].title + ', next level' : action + ' ' + games[id].title} onClick={() => onSelect(id)}>
          <span className="arc-art"><GamePreview id={id} /></span>
          <span className="arc-card-body">
            <span className="arc-card-info"><strong>{games[id].title}</strong>{best > 0 && <small>Best {best}</small>}</span>
            <span className="arc-card-action"><Play size={13} fill="currentColor" />{action}</span>
          </span>
        </button>)}
      </div>
    </div>
    <dialog ref={dialog} className="arc-dialog" aria-label={selected ? games[selected].title : 'Arcade game'}
      onClick={e => { if (e.target === e.currentTarget) onSelect(null); }}
      onCancel={e => { e.preventDefault(); onSelect(null); }}
      onKeyDownCapture={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) onSelect(null); } }}>
      {selected && <div className="arc-room"><Suspense fallback={<button className="arc-text-button" onClick={() => onSelect(null)}>Back to games</button>}>
        <ArcadePlayer key={selected} id={selected} onLibrary={() => onSelect(null)} />
      </Suspense></div>}
    </dialog>
  </section>;
}
