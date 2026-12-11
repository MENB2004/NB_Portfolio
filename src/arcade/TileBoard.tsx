import { useRef, useState, type KeyboardEvent } from 'react';
import { symbols, symbolNames, winLine, type Memory, type TicTacToe } from './boards';

import type { Lights } from './lights';

interface Props { game: TicTacToe | Memory | Lights; active: boolean; onChoose: (index: number) => void }

export default function TileBoard({ game, active, onChoose }: Props) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [cursor, setCursor] = useState(0);
  const cols = game.id === 'lights' ? game.level + 2 : game.id === 'memory' ? 4 : 3;
  const count = game.id === 'memory' ? game.deck.length : cols * cols;
  const rows = count / cols;
  const winning = game.id === 'tictactoe' ? winLine(game) : undefined;
  function navigate(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (!active || e.altKey || e.metaKey || e.ctrlKey) return;
    const offset: Record<string, number> = { arrowleft: -1, a: -1, arrowright: 1, d: 1, arrowup: -cols, w: -cols, arrowdown: cols, s: cols };
    const step = offset[e.key.toLowerCase()];
    if (!step) return;
    e.preventDefault(); e.stopPropagation();
    buttons.current[(i + step + count) % count]?.focus();
  }
  return <div role="group" aria-label={game.id === 'lights' ? 'Light switches' : game.id === 'memory' ? 'Memory cards' : 'Tic-Tac-Toe board'}
    className={'arc-tiles arc-tiles-' + cols} style={{ gridTemplateColumns: 'repeat(' + cols + ',1fr)', gridTemplateRows: 'repeat(' + rows + ',1fr)', aspectRatio: cols + '/' + rows }}>
    {Array.from({ length: count }, (_, i) => {
      let face: string, label: string, state: string, unavailable: boolean;
      if (game.id === 'memory') {
        const matched = game.matched.includes(game.deck[i]);
        const visible = matched || game.faceUp.includes(i);
        face = visible ? symbols[game.deck[i]] : '✦';
        state = matched ? 'matched' : visible ? 'flipped' : 'back';
        label = 'Card ' + (i + 1) + ', ' + (visible ? symbolNames[game.deck[i]] : 'face down') + (matched ? ', matched' : '');
        unavailable = visible || game.wait > 0;
      } else if (game.id === 'lights') {
        const on = game.lamps[i];
        face = on ? '●' : '○';
        state = on ? 'lit' : 'dark';
        label = 'Light ' + (i + 1) + ', ' + (on ? 'on' : 'off');
        unavailable = false;
      } else {
        face = game.squares[i];
        state = winning?.includes(i) ? 'matched' : face;
        label = 'Square ' + (i + 1) + ', ' + (face || 'empty');
        unavailable = Boolean(face) || game.thinking > 0;
      }
      return <button key={i} type="button" ref={el => { buttons.current[i] = el; }}
        tabIndex={active && i === cursor ? 0 : -1} aria-label={label} aria-disabled={!active || unavailable}
        data-face={state} aria-pressed={game.id === 'lights' ? game.lamps[i] : undefined} onFocus={() => setCursor(i)} onKeyDown={e => navigate(e, i)}
        onClick={() => { if (active && !unavailable) onChoose(i); }}>{face}</button>;
    })}
  </div>;
}
