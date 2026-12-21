import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Flame, Gamepad2, Keyboard, Play, Shuffle, Sparkles, Terminal, Trophy, Volume2, VolumeX } from 'lucide-react';
import TerminalConsole from '../components/TerminalConsole';
import { canAdvance, gameIds, games, type GameId } from './catalog';
import { getRankInfo, readArcadeMeta, readProgress } from './progress';
import { isMuted, toggleMute } from './sound';
import GamePreview from './GamePreview';
import type { Project } from '../data/portfolio';
import './arcade.css';

const ArcadePlayer = lazy(() => import('./ArcadePlayer'));

type Genre = 'all' | 'action' | 'puzzle' | 'classic' | 'unbeaten';

const GAME_META: Record<
  GameId,
  { genre: Exclude<Genre, 'all' | 'unbeaten'>; desc: string; controls: string }
> = {
  snake: { genre: 'classic', desc: 'Steer around growing gate barriers and chain fruit combos.', controls: 'Arrows / Swipe' },
  tetris: { genre: 'classic', desc: 'Clear lines before the rising stack overtakes the board.', controls: '← → ↑ ↓ · Space' },
  pong: { genre: 'action', desc: 'First to five rallies against escalating paddle speed.', controls: '↑ ↓ / Drag' },
  space: { genre: 'action', desc: 'Break staggered alien waves dodging twin-column fire.', controls: '← → / A D · Space' },
  tictactoe: { genre: 'puzzle', desc: 'Climb three tiers ending with an unbeatable final AI.', controls: 'Click / Arrows' },
  memory: { genre: 'puzzle', desc: 'Match pairs across expanding 8, 10, and 12-pair boards.', controls: 'Click / Enter' },
  breakout: { genre: 'action', desc: 'Shatter standard and armored brick walls on one paddle.', controls: '← → / Drag · Space' },
  '2048': { genre: 'puzzle', desc: 'Merge matching powers of two into the 2048 target tile.', controls: 'Arrows / Swipe' },
  lights: { genre: 'puzzle', desc: 'Toggle adjacent grids to switch every single lamp dark.', controls: 'Click / Enter' },
  flappy: { genre: 'action', desc: 'Weave through narrowing neon gates that move on higher levels.', controls: 'Tap / Space / ↑' },
  dino: { genre: 'action', desc: 'Jump spikes and duck high drones as runner speed ramps up.', controls: '↑ Space · ↓ Duck' },
  asteroids: { genre: 'action', desc: 'Blast splitting asteroids across endless escalating sectors.', controls: '← → ↑ · Space' },
  catcher: { genre: 'action', desc: 'Catch stars & gems for ×5 streaks while dodging meteors.', controls: '← → / Drag' },
  frogger: { genre: 'classic', desc: 'Hop through speeding multi-lane cyber traffic to the top.', controls: 'Arrows / Tap' },
  mines: { genre: 'puzzle', desc: 'Safe first click, flag mines, clear expanding grids up to 10×10.', controls: 'Click · Right-Click / Flag' },
  simon: { genre: 'puzzle', desc: 'Repeat glowing audio sequences that grow longer and faster.', controls: 'Click / Tap Pads' },
  whack: { genre: 'action', desc: 'Smash bugs & gold targets for streaks while avoiding bombs.', controls: 'Click / Tap Grid' },
  reaction: { genre: 'classic', desc: 'Hit shrinking, moving targets inside a live ms reflex window.', controls: 'Click / Tap Target' },
  cipher: { genre: 'puzzle', desc: 'Crack tech & security terms before your tries run out.', controls: 'Type A–Z / Keys' },
  connect4: { genre: 'classic', desc: 'Align four discs against an AI that sharpens every win.', controls: 'Click / Keys 1–7' },
};

const GENRE_TABS: Array<{ id: Genre; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'action', label: 'Action' },
  { id: 'puzzle', label: 'Puzzle' },
  { id: 'classic', label: 'Classic' },
  { id: 'unbeaten', label: 'Unbeaten' },
];

function readLibrary() {
  return gameIds.map(id => {
    const { best, round } = readProgress(id);
    const saved = round as { id?: string; level?: number; result?: string } | null;
    let action = 'Play';
    if (saved?.id === id && typeof saved.result === 'string') {
      if (saved.result === '') action = 'Resume';
      else if (canAdvance({ id, result: saved.result, level: saved.level })) action = 'Next level';
    }
    const target = games[id].milestone;
    return {
      id,
      best,
      target,
      earned: best >= target,
      pct: Math.min(100, Math.round((best / Math.max(1, target)) * 100)),
      action,
      ...GAME_META[id],
    };
  });
}

interface Props {
  selected: GameId | null;
  fromTerminal: boolean;
  onSelect: (id: GameId | null) => void;
  onOpenTerminal?: () => void;
  onNavigate?: (hash: string) => void;
  onOpenProject?: (project: Project) => void;
}

export default function ArcadeRoom({
  selected,
  fromTerminal,
  onSelect,
  onOpenTerminal,
  onNavigate,
  onOpenProject,
}: Props) {
  const [library, setLibrary] = useState(readLibrary);
  const [meta, setMeta] = useState(readArcadeMeta);
  const [genre, setGenre] = useState<Genre>('all');
  const [muted, setMutedState] = useState<boolean>(() => isMuted());
  const dialog = useRef<HTMLDialogElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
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
      if (!fromTerminal && lastGame.current && !document.querySelector('dialog[open]')) {
        cards.current[lastGame.current]?.focus({ preventScroll: true });
      }
    }
  }, [selected, fromTerminal]);

  useEffect(() => {
    if (selected) return;
    const refresh = () => {
      setLibrary(readLibrary());
      setMeta(readArcadeMeta());
    };
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [selected]);

  const stats = useMemo(() => {
    const earned = library.filter(item => item.earned).length;
    const totalBest = library.reduce((sum, item) => sum + item.best, 0);
    const activeRounds = library.filter(item => item.action === 'Resume' || item.action === 'Next level').length;
    const rank = getRankInfo(meta.xp, earned);
    return { earned, totalBest, activeRounds, rank };
  }, [library, meta.xp]);

  const visibleCabinets = useMemo(() => {
    if (genre === 'all') return library;
    if (genre === 'unbeaten') return library.filter(item => !item.earned);
    return library.filter(item => item.genre === genre);
  }, [genre, library]);

  const handleRandomPlay = () => {
    const unbeaten = visibleCabinets.filter(item => !item.earned);
    const pool = unbeaten.length > 0 ? unbeaten : visibleCabinets.length > 0 ? visibleCabinets : library;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) onSelect(pick.id);
  };

  return (
    <section id="games" className="games-section section-space" aria-labelledby="games-title">
      <div className="frame workstation-shell">
        <header className="games-heading">
          <div className="games-heading-top">
            <div>
              <p className="chapter-eyebrow arcade-chapter-eyebrow">
                <Terminal size={13} aria-hidden="true" />
                <span>Intermission · Developer Workstation</span>
              </p>
              <h2 id="games-title" className="display-heading hero-heading" tabIndex={-1}>
                Terminal &amp; Arcade
              </h2>
            </div>

            <div className="workstation-hud" aria-label="Arcade progress summary">
              <div className="hud-stat">
                <span><Trophy size={13} aria-hidden="true" /> Milestones</span>
                <strong>{stats.earned} / {gameIds.length}</strong>
              </div>
              <div className="hud-stat">
                <span><Flame size={13} aria-hidden="true" /> Streak</span>
                <strong>{meta.streak} <em className="hud-sub">best {meta.bestStreak}</em></strong>
              </div>
              <div className="hud-stat">
                <span><Gamepad2 size={13} aria-hidden="true" /> Saved Score</span>
                <strong>{stats.totalBest}</strong>
              </div>
              <button
                type="button"
                className="hud-sound-btn"
                onClick={() => setMutedState(toggleMute())}
                aria-label={muted ? 'Unmute arcade audio' : 'Mute arcade audio'}
                title={muted ? 'Sound OFF' : 'Sound ON'}
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                <span>{muted ? 'SFX Off' : 'SFX On'}</span>
              </button>
            </div>
          </div>

          {/* Rank & XP Progression Strip */}
          <div className="arcade-rank-bar" aria-label={`Player rank ${stats.rank.title}`}>
            <div className="rank-bar-left">
              <span className="rank-badge">
                <Sparkles size={13} aria-hidden="true" />
                {stats.rank.title}
              </span>
              <span className="rank-xp-text">
                <strong>{stats.rank.totalXp} XP</strong>
                {stats.rank.nextTitle && ` · ${stats.rank.nextXp! - stats.rank.totalXp} XP to ${stats.rank.nextTitle}`}
              </span>
            </div>
            <div className="rank-bar-track" aria-hidden="true">
              <i style={{ width: `${stats.rank.pct}%` }} />
            </div>
            <div className="rank-bar-right">
              <span>{meta.dailyStreak || 0}d daily</span>
              <span>{meta.clears} clears</span>
            </div>
          </div>

          <p>
            Run safe portfolio commands directly inside the embedded shell, or play {gameIds.length} retro arcade cabinets with escalating level difficulty, Web Audio SFX, XP ranks, and local high-score persistence.
          </p>
        </header>

        {/* Live Embedded Simulated CLI */}
        <div className="workstation-terminal-wrap" aria-label="Embedded interactive portfolio terminal">
          <TerminalConsole
            mode="embedded"
            onPopOut={onOpenTerminal}
            onNavigate={hash => {
              if (onNavigate) onNavigate(hash);
              else document.getElementById(hash.replace(/^#/, ''))?.scrollIntoView();
            }}
            onOpenGames={id => {
              if (id) onSelect(id);
              else deckRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            onOpenProject={project => {
              if (onOpenProject) onOpenProject(project);
              else location.hash = '#project-' + project.id;
            }}
          />
        </div>

        {/* Arcade Cabinet Deck */}
        <div ref={deckRef} className="cabinet-deck-head">
          <div className="cabinet-deck-title">
            <p className="small-label">
              <Gamepad2 size={13} aria-hidden="true" /> Arcade Cabinet Deck · {gameIds.length} Games
            </p>
            <div className="cabinet-filters" role="group" aria-label="Filter arcade games by genre">
              {GENRE_TABS.map(tab => {
                const count =
                  tab.id === 'all'
                    ? library.length
                    : tab.id === 'unbeaten'
                      ? library.filter(item => !item.earned).length
                      : library.filter(item => item.genre === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className="cabinet-filter-btn"
                    aria-pressed={genre === tab.id}
                    onClick={() => setGenre(tab.id)}
                  >
                    <span>{tab.label}</span>
                    <em>{count}</em>
                  </button>
                );
              })}
            </div>
          </div>

          <button type="button" className="cabinet-random-btn" onClick={handleRandomPlay}>
            <Shuffle size={15} aria-hidden="true" />
            <span>Surprise me</span>
          </button>
        </div>

        <div className="arc-library">
          {visibleCabinets.map(({ id, best, target, earned, pct, action, desc, controls, genre: cat }) => (
            <button
              key={id}
              type="button"
              className={`arc-card cover-${id}${earned ? ' is-earned' : ''}`}
              ref={el => { cards.current[id] = el; }}
              aria-haspopup="dialog"
              data-cursor="Play"
              aria-label={
                action === 'Next level'
                  ? `${games[id].title}, next level`
                  : `${action} ${games[id].title}`
              }
              onClick={() => onSelect(id)}
            >
              <span className="arc-art">
                <span className="arc-genre-pill">{cat}</span>
                {earned && (
                  <span className="arc-earned-pill">
                    <Trophy size={11} aria-hidden="true" /> Earned
                  </span>
                )}
                <GamePreview id={id} />
                <span className="arc-scanlines" aria-hidden="true" />
              </span>

              <span className="arc-card-body">
                <span className="arc-card-top">
                  <strong>{games[id].title}</strong>
                  <span className="arc-card-action">
                    <Play size={12} fill="currentColor" aria-hidden="true" />
                    {action}
                  </span>
                </span>

                <span className="arc-card-desc">{desc}</span>

                <span className="arc-card-controls">
                  <Keyboard size={12} aria-hidden="true" />
                  <span>{controls}</span>
                </span>

                <span className="arc-milestone">
                  <span className="arc-milestone-row">
                    <span>Best {best}</span>
                    <span>Target {target}</span>
                  </span>
                  <span className="arc-milestone-track" aria-hidden="true">
                    <i style={{ width: `${pct}%` }} />
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <dialog
        ref={dialog}
        className="arc-dialog"
        aria-label={selected ? games[selected].title : 'Arcade game'}
        onClick={e => { if (e.target === e.currentTarget) onSelect(null); }}
        onCancel={e => { e.preventDefault(); onSelect(null); }}
        onKeyDownCapture={e => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            if (!e.repeat) onSelect(null);
          }
        }}
      >
        {selected && (
          <div className="arc-room">
            <Suspense fallback={<button className="arc-text-button" onClick={() => onSelect(null)}>Back to games</button>}>
              <ArcadePlayer key={selected} id={selected} fromTerminal={fromTerminal} onLibrary={() => onSelect(null)} />
            </Suspense>
          </div>
        )}
      </dialog>
    </section>
  );
}
