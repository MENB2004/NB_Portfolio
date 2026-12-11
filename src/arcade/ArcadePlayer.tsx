import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Grid3X3, Pause, Play, RotateCcw } from 'lucide-react';
import { canAdvance, games, type Control, type GameId } from './catalog';
import { advance, canvasSizes, control, detail, draw, levelTitle, newGame, nextRound, restore } from './engine';
import { flipCard, pickSquare } from './boards';
import { readProgress, saveProgress } from './progress';
import { switchLamp } from './lights';
import { movePaddle } from './breakout';
import { clampPaddle } from './pong';
import TileBoard from './TileBoard';

type Phase = 'playing' | 'paused' | 'over';
const keyMap: Record<string, Control | undefined> = {
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', ' ': 'action',
};
const touchKeys: Partial<Record<GameId, Control[]>> = {
  snake: ['left','up','down','right'], tetris: ['left','up','down','right','action'], pong: ['up','down'], space: ['left','right','action'],
  breakout: ['left','right','action'], '2048': ['left','up','down','right'],
};
const arrows = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown };

export default function ArcadePlayer({ id, onLibrary }: { id: GameId; onLibrary: () => void }) {
  const [initial] = useState(() => {
    const { best, round } = readProgress(id);
    const previous = restore(id, round);
    return { best, game: previous?.result ? nextRound(previous) : previous ?? newGame(id) };
  });
  const run = useRef(initial.game);
  const game = run.current;
  const boardLevel = 'level' in game ? game.level : undefined;
  const best = useRef(Math.max(initial.best, initial.game.score));
  const [phase, setPhase] = useState<Phase>('playing');
  const currentPhase = useRef(phase);
  const [, refresh] = useReducer((v: number) => v + 1, 0);
  const held = useRef(new Set<Control>());
  const repeat = useRef(180);
  const stage = useRef<HTMLDivElement>(null);
  const overlayButton = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);

  const transition = useCallback((next: Phase) => {
    held.current.clear();
    gesture.current = null;
    currentPhase.current = next;
    setPhase(next);
  }, []);
  const save = useCallback(() => {
    best.current = saveProgress(run.current, best.current);
  }, []);
  const pause = useCallback(() => {
    if (currentPhase.current === 'playing') { transition('paused'); save(); }
  }, [save, transition]);
  const focusBoard = useCallback(() => {
    const tile = stage.current?.querySelector<HTMLButtonElement>('.arc-tiles button[tabindex="0"]');
    (tile ?? stage.current)?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) draw(ctx, run.current);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing') focusBoard();
    else overlayButton.current?.focus({ preventScroll: true });
  }, [phase, focusBoard, boardLevel]);

  useEffect(() => {
    save();
    const hidden = () => { if (document.hidden) pause(); };
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [pause, save]);

  const finish = useCallback(() => {
    if (run.current.result) { transition('over'); save(); }
  }, [save, transition]);

  const waitingForPlayer = run.current.id === '2048' || run.current.id === 'lights'
    || (run.current.id === 'memory' && run.current.wait === 0)
    || (run.current.id === 'tictactoe' && run.current.thinking === 0);
  useEffect(() => {
    if (phase !== 'playing' || waitingForPlayer) return;
    const ctx = canvas.current?.getContext('2d');
    let last = performance.now(), savedAt = last, frame = 0;
    const tick = (now: number) => {
      if (currentPhase.current !== 'playing') return;
      const ms = Math.min(40, Math.max(0, now - last));
      last = now;
      const game = run.current, previousScore = game.score, previousDetail = detail(game)[1];
      if (game.id === 'tetris' && held.current.size) {
        repeat.current -= ms;
        if (repeat.current <= 0) {
          for (const key of held.current) {
            if (key === 'left' || key === 'right' || key === 'down') control(game, key);
          }
          repeat.current = 80;
        }
      }
      const boardChanged = advance(game, ms, held.current);
      if (ctx) draw(ctx, game);
      if (boardChanged || previousScore !== game.score || previousDetail !== detail(game)[1] || game.result) {
        best.current = Math.max(best.current, game.score);
        refresh();
      }
      if (game.result) { finish(); return; }
      if (boardChanged || now - savedAt >= 1200) { save(); savedAt = now; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, save, finish, waitingForPlayer]);

  function play(restart = false) {
    if (restart || run.current.result) {
      save();
      run.current = restart ? newGame(id) : nextRound(run.current);
    }
    transition('playing');
    save(); refresh(); focusBoard();
  }
  function press(key: Control) {
    if (currentPhase.current !== 'playing' || held.current.has(key)) return;
    held.current.add(key); repeat.current = 180;
    control(run.current, key);
    if (run.current.id === '2048') save();
    best.current = Math.max(best.current, run.current.score);
    finish(); refresh();
  }
  function choose(i: number) {
    if (currentPhase.current !== 'playing') return;
    const s = run.current;
    const changed = s.id === 'lights' ? switchLamp(s, i) : s.id === 'memory' ? flipCard(s, i) : s.id === 'tictactoe' && pickSquare(s, i);
    if (changed) { save(); refresh(); finish(); }
  }

  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (key === 'p' || key === 'r') {
      e.preventDefault();
      if (e.repeat) return;
      if (key === 'r') play(true);
      else if (phase === 'playing') pause();
      else if (phase === 'paused') play();
      return;
    }
    if (phase !== 'playing' || id === 'tictactoe' || id === 'memory' || id === 'lights') return;
    // Space and Enter on toolbar buttons retain their native activation.
    if ((e.target as HTMLElement).closest('button') && (key === ' ' || key === 'enter')) return;
    const mapped = keyMap[key];
    if (mapped) { e.preventDefault(); if (!e.repeat) press(mapped); }
  }
  const spec = games[id], [label, value] = detail(game);
  const tiles = game.id === 'memory' || game.id === 'tictactoe' || game.id === 'lights';
  const size = game.id in canvasSizes ? canvasSizes[game.id as keyof typeof canvasSizes] : null;
  const next = phase === 'over' && canAdvance(game);

  function positionPaddle(e: PointerEvent<HTMLDivElement>) {
    const target = canvas.current, current = run.current;
    if (!target || (current.id !== 'pong' && current.id !== 'breakout')) return;
    const box = target.getBoundingClientRect();
    const scale = Math.min(box.width / target.width, box.height / target.height);
    if (!scale) return;
    const x = (e.clientX - box.left - (box.width - target.width * scale) / 2) / scale;
    const y = (e.clientY - box.top - (box.height - target.height * scale) / 2) / scale;
    if (current.id === 'pong') current.player = clampPaddle(y);
    else movePaddle(current, x);
  }
  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (phase !== 'playing' || !e.isPrimary || e.button !== 0 || !['snake','2048','pong','breakout'].includes(id)) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    focusBoard(); positionPaddle(e);
  }
  function pointerUp(e: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== e.pointerId || currentPhase.current !== 'playing') return;
    gesture.current = null;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (id === 'snake' || id === '2048') {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 15) return;
      const key: Control = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      press(key); held.current.delete(key);
    } else if (id === 'breakout' && Math.hypot(dx, dy) < 10) {
      press('action'); held.current.delete('action');
    }
  }
  return <div className="arc-player" onKeyDown={keys} onKeyUp={e => { const key = keyMap[e.key.toLowerCase()]; if (key) held.current.delete(key); }}>
    <div className="arc-titlebar">
      <div><button type="button" className="arc-text-button" onClick={() => { save(); onLibrary(); }}><Grid3X3 size={14} /> All games</button><h3>{spec.title}</h3><p className="arc-level" aria-live="polite">{levelTitle(game)}</p></div>
      <div className="arc-tools">
        <button type="button" aria-label={phase === 'paused' ? 'Resume game' : 'Pause game'} title="Pause or resume (P)"
          disabled={phase === 'over'} onClick={() => phase === 'playing' ? pause() : play()}>
          {phase === 'paused' ? <Play size={17} /> : <Pause size={17} />}
        </button>
        <button type="button" aria-label="Restart game" title="Restart (R)" onClick={() => play(true)}><RotateCcw size={17} /></button>
      </div>
    </div>
    <dl className="arc-hud">
      <div><dt>Score</dt><dd>{game.score}</dd></div><div><dt>Personal best</dt><dd>{best.current}</dd></div><div><dt>{label}</dt><dd>{value}</dd></div>
    </dl>
    <div ref={stage} className={'arc-stage arc-stage-' + id} tabIndex={-1} aria-label={spec.title + ' playfield'}
      onPointerDown={pointerDown} onPointerMove={e => { if (gesture.current?.id === e.pointerId) positionPaddle(e); }}
      onPointerUp={pointerUp} onLostPointerCapture={() => { gesture.current = null; }}>
      {tiles ? <TileBoard key={game.id + game.level} game={game} active={phase === 'playing'} onChoose={choose} />
        : game.id === '2048' ? <div className="arc-merge" role="img" aria-label={'2048 board, ' + game.tiles.join(', ')}>
          {game.tiles.map((v,i) => <span key={i} data-tone={Math.min(6, Math.log2(v || 1))}>{v || ''}</span>)}
        </div> : size && <canvas ref={canvas} width={size[0]} height={size[1]} role="img" aria-label={spec.title + ' game board'} />}
      {phase !== 'playing' && <div className="arc-overlay">
        <strong role="status">{phase === 'paused' ? 'Paused' : game.result}</strong>
        {phase === 'over' && <span>{next ? 'Score' : 'Final score'} · {game.score}</span>}
        <button type="button" className="arc-play" ref={overlayButton} onClick={() => play()}><Play size={15} fill="currentColor" />
          {phase === 'paused' ? 'Resume' : next ? 'Next level' : 'Play again'}</button>
      </div>}
    </div>
    {touchKeys[id] && <div className="arc-pad" role="group" aria-label="Game controls">
      {touchKeys[id]!.map(key => {
        const Icon = key !== 'action' ? arrows[key] : undefined;
        const name = key === 'action' ? (id === 'space' ? 'Fire' : id === 'breakout' ? 'Launch' : 'Drop') : id === 'tetris' && key === 'up' ? 'Rotate' : key;
        return <button key={key} type="button" aria-label={name} title={name} disabled={phase !== 'playing'}
          onPointerDown={e => {
            if (e.button !== 0) return;
            e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); focusBoard(); press(key);
          }}
          onPointerUp={() => held.current.delete(key)} onPointerCancel={() => held.current.delete(key)} onLostPointerCapture={() => held.current.delete(key)}
          onClick={e => { if (e.detail === 0) { press(key); held.current.delete(key); } }}>
          {name === 'Rotate' ? <RotateCcw size={17} /> : Icon ? <Icon size={19} /> : name}
        </button>;
      })}
    </div>}
    <p className="arc-hint">{spec.hint} <span>P pauses · R restarts · Esc returns to games.</span></p>
  </div>;
}
