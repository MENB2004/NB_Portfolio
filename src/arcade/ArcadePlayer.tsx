import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bomb, Bug, Flag, Grid3X3, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { canAdvance, games, type Control, type GameId } from './catalog';
import { advance, canvasSizes, control, detail, draw, levelTitle, newGame, nextChallengeHint, nextRound, restore } from './engine';
import { flipCard, pickSquare } from './boards';
import { readProgress, recordRoundFinish, recordRoundStart, saveProgress } from './progress';
import { switchLamp } from './lights';
import { movePaddle } from './breakout';
import { clampPaddle } from './pong';
import { clampCatcher } from './catcher';
import { revealCell, toggleFlag } from './mines';
import { pressSimon, tickSimon } from './simon';
import { hitCell, tickWhack } from './whack';
import { clickReactionTarget, missReaction, tickReaction } from './reaction';
import { guessLetter } from './cipher';
import { C4_COLS, dropPlayerDisc, tickConnect4 } from './connect4';
import { isMuted, playSfx, toggleMute } from './sound';
import TileBoard from './TileBoard';

type Phase = 'playing' | 'paused' | 'over';
const keyMap: Record<string, Control | undefined> = {
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', ' ': 'action',
};
const touchKeys: Partial<Record<GameId, Control[]>> = {
  snake: ['left', 'up', 'down', 'right'],
  tetris: ['left', 'up', 'down', 'right', 'action'],
  pong: ['up', 'down'],
  space: ['left', 'right', 'action'],
  breakout: ['left', 'right', 'action'],
  '2048': ['left', 'up', 'down', 'right'],
  flappy: ['action'],
  dino: ['down', 'action'],
  asteroids: ['left', 'up', 'right', 'action'],
  catcher: ['left', 'right'],
  frogger: ['left', 'up', 'down', 'right'],
};
const arrows = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown };
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const SIMON_LABELS = ['Green', 'Pink', 'Purple', 'Amber'] as const;

export default function ArcadePlayer({ id, fromTerminal, onLibrary }: { id: GameId; fromTerminal: boolean; onLibrary: () => void }) {
  const [initial] = useState(() => {
    const { best, round } = readProgress(id);
    const previous = restore(id, round);
    const start = previous?.result ? nextRound(previous) : previous ?? newGame(id);
    return { best, startBest: best, game: start };
  });
  const run = useRef(initial.game);
  const game = run.current;
  const boardLevel = 'level' in game ? game.level : undefined;
  const startBest = useRef(initial.startBest);
  const best = useRef(Math.max(initial.best, initial.game.score));
  const roundStartScore = useRef(initial.game.score);
  const [phase, setPhase] = useState<Phase>('playing');
  const [muted, setMutedState] = useState<boolean>(() => isMuted());
  const [flagMode, setFlagMode] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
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
    if (currentPhase.current === 'playing') {
      transition('paused');
      save();
    }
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
    recordRoundStart();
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
    const g = run.current;
    if (!g.result) return;
    const won = canAdvance(g) || g.result === '2048 reached' || g.result === 'Lights out' || g.result === 'All pairs matched' || g.result === 'You win';
    const beatRecord = g.score > startBest.current && g.score > 0;
    setIsNewBest(beatRecord);
    if (beatRecord) startBest.current = g.score;
    recordRoundFinish(won, g.score - roundStartScore.current, beatRecord);
    playSfx(won ? 'levelUp' : 'gameOver');
    transition('over');
    save();
  }, [save, transition]);

  const waitingForPlayer =
    run.current.id === '2048' ||
    run.current.id === 'lights' ||
    run.current.id === 'mines' ||
    run.current.id === 'cipher' ||
    (run.current.id === 'memory' && run.current.wait === 0) ||
    (run.current.id === 'tictactoe' && run.current.thinking === 0) ||
    (run.current.id === 'connect4' && run.current.thinking === 0);

  useEffect(() => {
    if (phase !== 'playing' || waitingForPlayer) return;
    const ctx = canvas.current?.getContext('2d');
    let last = performance.now(), savedAt = last, frame = 0;
    const tick = (now: number) => {
      if (currentPhase.current !== 'playing') return;
      const ms = Math.min(40, Math.max(0, now - last));
      last = now;
      const g = run.current;
      const previousScore = g.score;
      const previousDetail = detail(g)[1];
      let boardChanged = false;

      if (g.id === 'tetris' && held.current.size) {
        repeat.current -= ms;
        if (repeat.current <= 0) {
          for (const key of held.current) {
            if (key === 'left' || key === 'right' || key === 'down') control(g, key);
          }
          repeat.current = 80;
        }
      }

      if (g.id === 'simon') {
        const res = tickSimon(g, ms);
        boardChanged = res.changed;
        if (res.tone !== null) playSfx('simon', res.tone);
      } else if (g.id === 'whack') {
        boardChanged = tickWhack(g, ms);
      } else if (g.id === 'reaction') {
        boardChanged = tickReaction(g, ms);
      } else if (g.id === 'connect4') {
        const res = tickConnect4(g, ms);
        boardChanged = res !== 'none';
        if (res === 'drop') playSfx('click');
      } else {
        boardChanged = advance(g, ms, held.current);
      }

      if (g.score > previousScore && !g.result) {
        playSfx('score', Math.floor(g.score / 25));
      }
      if (ctx) draw(ctx, g);
      if (boardChanged || previousScore !== g.score || previousDetail !== detail(g)[1] || g.result) {
        best.current = Math.max(best.current, g.score);
        refresh();
      }
      if (g.result) { finish(); return; }
      if (boardChanged || now - savedAt >= 1200) { save(); savedAt = now; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, save, finish, waitingForPlayer]);

  function play(restart = false) {
    if (restart || run.current.result) {
      save();
      const nextGame = restart ? newGame(id) : nextRound(run.current);
      run.current = nextGame;
      roundStartScore.current = nextGame.score;
      setIsNewBest(false);
      recordRoundStart();
      if (restart) playSfx('click');
    }
    transition('playing');
    save();
    refresh();
    focusBoard();
  }

  function press(key: Control) {
    if (currentPhase.current !== 'playing' || held.current.has(key)) return;
    held.current.add(key);
    repeat.current = 180;
    const g = run.current;
    const prevScore = g.score;
    control(g, key);
    if (g.id === 'flappy' && (key === 'action' || key === 'up')) playSfx('flap');
    else if (g.id === 'dino' && (key === 'action' || key === 'up')) playSfx('jump');
    else if ((g.id === 'space' || g.id === 'asteroids') && key === 'action') playSfx('laser');
    else if (g.id === 'frogger' && key !== 'action') playSfx('click');
    else if (g.score > prevScore) playSfx('score');

    if (g.id === '2048') save();
    best.current = Math.max(best.current, g.score);
    finish();
    refresh();
  }

  function choose(i: number) {
    if (currentPhase.current !== 'playing') return;
    const s = run.current;
    const changed =
      s.id === 'lights' ? switchLamp(s, i)
        : s.id === 'memory' ? flipCard(s, i)
          : s.id === 'tictactoe' ? pickSquare(s, i)
            : false;
    if (changed) {
      playSfx('click');
      save();
      refresh();
      finish();
    }
  }

  function handleMinesCell(i: number, forceFlag = false) {
    const s = run.current;
    if (currentPhase.current !== 'playing' || s.id !== 'mines') return;
    if (forceFlag || flagMode) {
      if (toggleFlag(s, i)) {
        playSfx('flag');
        save();
        refresh();
      }
      return;
    }
    const res = revealCell(s, i);
    if (res === 'open') playSfx('click');
    else if (res === 'boom') playSfx('hit');
    if (res !== 'none') {
      best.current = Math.max(best.current, s.score);
      save();
      refresh();
      finish();
    }
  }

  function handleSimonPad(pad: number) {
    const s = run.current;
    if (currentPhase.current !== 'playing' || s.id !== 'simon') return;
    const res = pressSimon(s, pad);
    if (res === 'none') return;
    if (res === 'ok' || res === 'clear') playSfx('simon', pad);
    else if (res === 'wrong') playSfx('wrong');
    best.current = Math.max(best.current, s.score);
    save();
    refresh();
    finish();
  }

  function handleWhack(i: number) {
    const s = run.current;
    if (currentPhase.current !== 'playing' || s.id !== 'whack') return;
    const res = hitCell(s, i);
    if (res === 'hit') playSfx('score', s.streak);
    else if (res === 'gold') playSfx('combo');
    else if (res === 'bomb') playSfx('hit');
    else if (res === 'none') playSfx('wrong');
    best.current = Math.max(best.current, s.score);
    save();
    refresh();
    finish();
  }

  function handleCipherKey(ch: string) {
    const s = run.current;
    if (currentPhase.current !== 'playing' || s.id !== 'cipher') return;
    const res = guessLetter(s, ch);
    if (res === 'hit') playSfx('score', s.guessed.length);
    else if (res === 'miss') playSfx('wrong');
    if (res !== 'none') {
      best.current = Math.max(best.current, s.score);
      save();
      refresh();
      finish();
    }
  }

  function handleConnect4Col(col: number) {
    const s = run.current;
    if (currentPhase.current !== 'playing' || s.id !== 'connect4') return;
    const res = dropPlayerDisc(s, col);
    if (res === 'none') return;
    playSfx('click');
    best.current = Math.max(best.current, s.score);
    save();
    refresh();
    finish();
  }

  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (key === 'm' && id !== 'cipher') {
      e.preventDefault();
      if (!e.repeat) setMutedState(toggleMute());
      return;
    }
    if (key === 'p' && id !== 'cipher') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'playing') pause();
      else if (phase === 'paused') play();
      return;
    }
    if (key === 'r' && id !== 'cipher') {
      e.preventDefault();
      if (!e.repeat) play(true);
      return;
    }
    if (phase !== 'playing') return;

    if (id === 'cipher' && /^[a-z]$/.test(key)) {
      e.preventDefault();
      handleCipherKey(key);
      return;
    }
    if (id === 'connect4' && /^[1-7]$/.test(key)) {
      e.preventDefault();
      handleConnect4Col(Number(key) - 1);
      return;
    }
    if (['tictactoe', 'memory', 'lights', 'mines', 'simon', 'whack', 'reaction', 'cipher', 'connect4'].includes(id)) return;
    if ((e.target as HTMLElement).closest('button') && (key === ' ' || key === 'enter')) return;
    const mapped = keyMap[key];
    if (mapped) {
      e.preventDefault();
      if (!e.repeat) press(mapped);
    }
  }

  const spec = games[id];
  const [label, value] = detail(game);
  const tiles = game.id === 'memory' || game.id === 'tictactoe' || game.id === 'lights';
  const size = game.id in canvasSizes ? canvasSizes[game.id as keyof typeof canvasSizes] : null;
  const next = phase === 'over' && canAdvance(game);
  const escalation = next ? nextChallengeHint(game) : null;

  function positionPaddle(e: PointerEvent<HTMLDivElement>) {
    const target = canvas.current;
    const current = run.current;
    if (!target || (current.id !== 'pong' && current.id !== 'breakout' && current.id !== 'catcher')) return;
    const box = target.getBoundingClientRect();
    const scale = Math.min(box.width / target.width, box.height / target.height);
    if (!scale) return;
    const x = (e.clientX - box.left - (box.width - target.width * scale) / 2) / scale;
    const y = (e.clientY - box.top - (box.height - target.height * scale) / 2) / scale;
    if (current.id === 'pong') current.player = clampPaddle(y);
    else if (current.id === 'breakout') movePaddle(current, x);
    else if (current.id === 'catcher') current.x = clampCatcher(x);
  }

  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (phase !== 'playing' || !e.isPrimary || e.button !== 0) return;
    if (id === 'flappy') {
      press('action');
      held.current.delete('action');
      return;
    }
    if (!['snake', '2048', 'pong', 'breakout', 'catcher'].includes(id)) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    focusBoard();
    positionPaddle(e);
  }

  function pointerUp(e: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== e.pointerId || currentPhase.current !== 'playing') return;
    gesture.current = null;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (id === 'snake' || id === '2048') {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 15) return;
      const key: Control = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      press(key);
      held.current.delete(key);
    } else if (id === 'breakout' && Math.hypot(dx, dy) < 10) {
      press('action');
      held.current.delete('action');
    }
  }

  return (
    <div
      className="arc-player"
      onKeyDown={keys}
      onKeyUp={e => { const key = keyMap[e.key.toLowerCase()]; if (key) held.current.delete(key); }}
    >
      <div className="arc-titlebar">
        <div>
          <button type="button" className="arc-text-button" onClick={() => { save(); onLibrary(); }}>
            <Grid3X3 size={14} /> {fromTerminal ? 'Back to terminal' : 'All games'}
          </button>
          <h3>{spec.title}</h3>
          <p className="arc-level" aria-live="polite">{levelTitle(game)}</p>
        </div>
        <div className="arc-tools">
          <button
            type="button"
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
            onClick={() => setMutedState(toggleMute())}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <button
            type="button"
            aria-label={phase === 'paused' ? 'Resume game' : 'Pause game'}
            title="Pause or resume (P)"
            disabled={phase === 'over'}
            onClick={() => (phase === 'playing' ? pause() : play())}
          >
            {phase === 'paused' ? <Play size={17} /> : <Pause size={17} />}
          </button>
          <button type="button" aria-label="Restart game" title="Restart (R)" onClick={() => play(true)}>
            <RotateCcw size={17} />
          </button>
        </div>
      </div>

      <dl className="arc-hud">
        <div><dt>Score</dt><dd>{game.score}</dd></div>
        <div><dt>Personal best</dt><dd>{best.current}</dd></div>
        <div><dt>{label}</dt><dd>{value}</dd></div>
      </dl>

      <div
        ref={stage}
        className={'arc-stage arc-stage-' + id}
        tabIndex={-1}
        aria-label={spec.title + ' playfield'}
        onPointerDown={pointerDown}
        onPointerMove={e => { if (gesture.current?.id === e.pointerId) positionPaddle(e); }}
        onPointerUp={pointerUp}
        onLostPointerCapture={() => { gesture.current = null; }}
      >
        {tiles ? (
          <TileBoard key={game.id + game.level} game={game} active={phase === 'playing'} onChoose={choose} />
        ) : game.id === '2048' ? (
          <div className="arc-merge" role="img" aria-label={'2048 board, ' + game.tiles.join(', ')}>
            {game.tiles.map((v, i) => <span key={i} data-tone={Math.min(6, Math.log2(v || 1))}>{v || ''}</span>)}
          </div>
        ) : game.id === 'mines' ? (
          <div className="arc-mines-wrap">
            <button
              type="button"
              className={`arc-flag-toggle${flagMode ? ' is-on' : ''}`}
              aria-pressed={flagMode}
              onClick={() => setFlagMode(prev => !prev)}
            >
              <Flag size={13} aria-hidden="true" />
              <span>{flagMode ? 'Flag mode ON' : 'Reveal mode'}</span>
            </button>
            <div
              className="arc-mines"
              style={{ gridTemplateColumns: `repeat(${game.size}, 1fr)` }}
              role="grid"
              aria-label={`Mine Grid ${game.size} by ${game.size}`}
            >
              {game.revealed.map((rev, idx) => {
                const fl = Boolean(game.flagged[idx]);
                const val = game.counts[idx];
                const isMine = rev && val === -1;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={phase !== 'playing' || Boolean(rev)}
                    data-open={rev ? 'true' : 'false'}
                    data-n={rev && val > 0 ? val : undefined}
                    data-mine={isMine ? 'true' : undefined}
                    aria-label={rev ? (isMine ? 'Mine' : `${val} adjacent mines`) : fl ? 'Flagged cell' : 'Hidden cell'}
                    onClick={() => handleMinesCell(idx, false)}
                    onContextMenu={e => { e.preventDefault(); handleMinesCell(idx, true); }}
                  >
                    {rev ? (isMine ? <Bomb size={12} /> : val > 0 ? val : '') : fl ? <Flag size={11} /> : ''}
                  </button>
                );
              })}
            </div>
          </div>
        ) : game.id === 'simon' ? (
          <div className="arc-simon-wrap">
            <p className="arc-simon-status">
              {game.phase === 'show' ? 'Watch & listen…' : `Your turn (${game.inputIndex} / ${game.sequence.length})`}
            </p>
            <div className="arc-simon" role="group" aria-label="Simon color pads">
              {[0, 1, 2, 3].map(pad => (
                <button
                  key={pad}
                  type="button"
                  className={`arc-simon-pad pad-${pad}${game.lit === pad ? ' is-lit' : ''}`}
                  disabled={phase !== 'playing' || game.phase !== 'input'}
                  aria-label={SIMON_LABELS[pad] + ' pad'}
                  onClick={() => handleSimonPad(pad)}
                >
                  <span>{SIMON_LABELS[pad]}</span>
                </button>
              ))}
            </div>
          </div>
        ) : game.id === 'whack' ? (
          <div className="arc-whack" role="grid" aria-label="Bug Smash 3 by 3 grid">
            {Array.from({ length: 9 }, (_, i) => {
              const up = game.active === i;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={phase !== 'playing'}
                  className={up ? `is-up is-${game.kind}` : ''}
                  aria-label={up ? (game.kind === 'bomb' ? 'Bomb decoy — avoid' : game.kind === 'gold' ? 'Gold bug' : 'Bug') : 'Empty hole'}
                  onClick={() => handleWhack(i)}
                >
                  {up ? (game.kind === 'bomb' ? <Bomb size={22} /> : <Bug size={24} />) : <span className="arc-hole" />}
                </button>
              );
            })}
          </div>
        ) : game.id === 'reaction' ? (
          <div
            className="arc-reaction-arena"
            role="application"
            aria-label="Reflex Dash target arena"
            onClick={e => {
              if (e.target !== e.currentTarget || phase !== 'playing') return;
              const res = missReaction(game);
              playSfx('wrong');
              save();
              refresh();
              if (res === 'over') finish();
            }}
          >
            <button
              type="button"
              className="arc-reaction-target"
              style={{
                left: `${game.x}%`,
                top: `${game.y}%`,
                width: `${game.radius * 2}px`,
                height: `${game.radius * 2}px`,
              }}
              aria-label="Hit target"
              onClick={e => {
                e.stopPropagation();
                if (phase !== 'playing') return;
                const res = clickReactionTarget(game);
                playSfx(res === 'clear' ? 'combo' : 'score', game.streak);
                best.current = Math.max(best.current, game.score);
                save();
                refresh();
                finish();
              }}
            >
              <i
                style={{
                  transform: `scale(${Math.max(0.25, 1 - game.elapsed / Math.max(1, game.windowMs))})`,
                }}
              />
            </button>
          </div>
        ) : game.id === 'cipher' ? (
          <div className="arc-cipher">
            <p className="arc-cipher-clue">{game.clue}</p>
            <div className="arc-cipher-word" aria-label="Hidden word">
              {[...game.word].map((ch, idx) => {
                const shown = game.guessed.includes(ch) || Boolean(game.result);
                return <span key={idx} className={shown ? 'is-shown' : ''}>{shown ? ch : '_'}</span>;
              })}
            </div>
            <div className="arc-cipher-lives" aria-hidden="true">
              {Array.from({ length: game.maxWrong }, (_, i) => (
                <i key={i} className={i < game.maxWrong - game.wrong ? 'is-live' : ''} />
              ))}
            </div>
            <div className="arc-cipher-kb" role="group" aria-label="Letters">
              {ALPHABET.map(ch => {
                const used = game.guessed.includes(ch);
                const hit = used && game.word.includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    disabled={phase !== 'playing' || used}
                    data-state={used ? (hit ? 'hit' : 'miss') : 'idle'}
                    onClick={() => handleCipherKey(ch)}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </div>
        ) : game.id === 'connect4' ? (
          <div className="arc-c4-wrap">
            <div className="arc-c4-drops" role="group" aria-label="Drop disc into column">
              {Array.from({ length: C4_COLS }, (_, col) => (
                <button
                  key={col}
                  type="button"
                  disabled={phase !== 'playing' || game.thinking > 0 || game.cells[col] !== 0}
                  aria-label={`Drop in column ${col + 1}`}
                  onClick={() => handleConnect4Col(col)}
                >
                  ↓ {col + 1}
                </button>
              ))}
            </div>
            <div className="arc-c4" role="grid" aria-label="Connect Four board">
              {game.cells.map((v, idx) => (
                <span
                  key={idx}
                  data-disc={v}
                  className={game.winLine.includes(idx) ? 'is-win' : ''}
                />
              ))}
            </div>
          </div>
        ) : (
          size && <canvas ref={canvas} width={size[0]} height={size[1]} role="img" aria-label={spec.title + ' game board'} />
        )}

        {phase !== 'playing' && (
          <div className="arc-overlay">
            {isNewBest && phase === 'over' && (
              <p className="arc-new-best">
                <Sparkles size={13} aria-hidden="true" /> NEW BEST!
              </p>
            )}
            <strong role="status">{phase === 'paused' ? 'Paused' : game.result}</strong>
            {phase === 'over' && (
              <span>{next ? 'Score' : 'Final score'} · {game.score}</span>
            )}
            {escalation && <p className="arc-escalation">{escalation}</p>}
            <button type="button" className="arc-play" ref={overlayButton} onClick={() => play()}>
              <Play size={15} fill="currentColor" />
              {phase === 'paused' ? 'Resume' : next ? 'Next level' : 'Play again'}
            </button>
          </div>
        )}
      </div>

      {touchKeys[id] && (
        <div className="arc-pad" role="group" aria-label="Game controls">
          {touchKeys[id]!.map(key => {
            const Icon = key !== 'action' ? arrows[key] : undefined;
            const name =
              key === 'action'
                ? id === 'space' || id === 'asteroids' ? 'Fire'
                  : id === 'breakout' ? 'Launch'
                    : id === 'flappy' ? 'Flap'
                      : id === 'dino' ? 'Jump'
                        : 'Drop'
                : id === 'tetris' && key === 'up' ? 'Rotate'
                  : id === 'asteroids' && key === 'up' ? 'Thrust'
                    : key;
            return (
              <button
                key={key}
                type="button"
                aria-label={name}
                title={name}
                disabled={phase !== 'playing'}
                onPointerDown={e => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  focusBoard();
                  press(key);
                }}
                onPointerUp={() => held.current.delete(key)}
                onPointerCancel={() => held.current.delete(key)}
                onLostPointerCapture={() => held.current.delete(key)}
                onClick={e => { if (e.detail === 0) { press(key); held.current.delete(key); } }}
              >
                {name === 'Rotate' ? <RotateCcw size={17} /> : Icon ? <Icon size={19} /> : name}
              </button>
            );
          })}
        </div>
      )}

      <p className="arc-hint">
        {spec.hint}{' '}
        <span>
          {id === 'cipher' ? 'Esc returns.' : 'P pauses · R restarts · M mutes · Esc returns.'}
        </span>
      </p>
    </div>
  );
}
