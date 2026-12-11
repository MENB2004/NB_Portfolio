import { integer, type Control, type Round } from './catalog.ts';
import { alienSprite, green, ink, pink, purple, shipSprite, sprite } from './pixels.ts';

const width = 300, height = 200, shipY = 179, cols = 7;
interface Shot { x: number; y: number }

export interface Space extends Round {
  id: 'space';
  player: number;
  aliens: number[];
  x: number;
  y: number;
  direction: number;
  shots: Shot[];
  bolts: Shot[];
  reload: number;
  enemyClock: number;
  grace: number;
  wave: number;
  lives: number;
}

function formation(s: Space) {
  s.aliens = Array.from({ length: cols * 3 }, (_, i) => i);
  s.x = 45; s.y = 21; s.direction = 1;
  s.shots = []; s.bolts = []; s.enemyClock = 1500;
}

export function newSpace(): Space {
  const s: Space = { id: 'space', score: 0, result: '', player: 150, aliens: [], x: 0, y: 0, direction: 1, shots: [], bolts: [], reload: 0, enemyClock: 1500, grace: 0, wave: 1, lives: 3 };
  formation(s);
  return s;
}

const alienX = (s: Space, i: number) => s.x + i % cols * 24
  + (s.wave % 3 === 2 && Math.floor(i / cols) % 2 ? 12 : 0);
const alienY = (s: Space, i: number) => s.y + Math.floor(i / cols) * 17
  + (s.wave % 3 === 0 ? (3 - Math.abs(3 - i % cols)) * 5 : 0);
const clampShip = (x: number) => Math.min(width - 12, Math.max(12, x));

export function shipControl(s: Space, control: Control) {
  if (control === 'left') s.player = clampShip(s.player - 4);
  if (control === 'right') s.player = clampShip(s.player + 4);
  if (control === 'action' && s.reload <= 0) {
    s.shots.push({ x: s.player, y: shipY - 6 }); s.reload = 230;
  }
}

export function tickSpace(s: Space, ms: number, held: ReadonlySet<Control>) {
  const dt = ms / 1000;
  s.reload = Math.max(0, s.reload - ms); s.grace = Math.max(0, s.grace - ms);
  s.player = clampShip(s.player + (Number(held.has('right')) - Number(held.has('left'))) * 145 * dt);
  if (held.has('action')) shipControl(s, 'action');
  s.x += s.direction * (14 + Math.min(40, (s.wave - 1) * 4) + (21 - s.aliens.length) * .9) * dt;
  const edge = s.direction > 0 ? Math.max(...s.aliens.map(i => alienX(s, i))) : Math.min(...s.aliens.map(i => alienX(s, i)));
  if ((s.direction > 0 && edge >= width - 14) || (s.direction < 0 && edge <= 14)) {
    s.x += (s.direction > 0 ? width - 14 : 14) - edge;
    s.direction *= -1; s.y += 8;
  }
  s.shots = s.shots.filter(shot => {
    shot.y -= 190 * dt;
    const index = s.aliens.findIndex(i => Math.abs(shot.x - alienX(s, i)) <= 9 && Math.abs(shot.y - alienY(s, i)) <= 7);
    if (index < 0) return shot.y > -4;
    const [alien] = s.aliens.splice(index, 1);
    s.score += (3 - Math.floor(alien / cols)) * 10;
    return false;
  });
  if (!s.aliens.length) { s.wave++; formation(s); return; }
  s.enemyClock -= ms;
  if (s.enemyClock <= 0) {
    const columns = [...new Set(s.aliens.map(i => i % cols))];
    const burst = s.wave >= 3 ? Math.min(2, columns.length) : 1;
    for (let n = 0; n < burst; n++) {
      const [column] = columns.splice(Math.floor(Math.random() * columns.length), 1);
      const shooter = Math.max(...s.aliens.filter(i => i % cols === column));
      s.bolts.push({ x: alienX(s, shooter), y: alienY(s, shooter) + 6 });
    }
    s.enemyClock = Math.max(420, 1450 - 75 * s.wave) + Math.random() * 380;
  }
  s.bolts = s.bolts.filter(bolt => {
    bolt.y += (75 + Math.min(s.wave, 14) * 5) * dt;
    if (s.grace <= 0 && Math.abs(bolt.y - shipY) < 8 && Math.abs(bolt.x - s.player) < 10) {
      s.lives--; s.grace = 950;
      return false;
    }
    return bolt.y < height;
  });
  if (!s.lives || s.aliens.some(i => alienY(s, i) + 7 >= shipY - 6)) s.result = 'Game over';
}

export function drawSpace(ctx: CanvasRenderingContext2D, s: Space) {
  ctx.fillStyle = ink; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#40324e';
  for (let i = 0; i < 39; i++) ctx.fillRect((i * 73 + 11) % width, (i * i * 17 + 43) % height, 1, 1);
  for (const i of s.aliens) sprite(ctx, alienSprite, alienX(s, i) - 9, alienY(s, i) - 8, [pink, purple, green][Math.floor(i / cols)], 2);
  sprite(ctx, shipSprite, s.player - 9, shipY - 6, s.grace > 0 ? '#f4e5ff' : green, 2);
  ctx.fillStyle = '#bcffd0'; s.shots.forEach(p => ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y), 2, 5));
  ctx.fillStyle = pink; s.bolts.forEach(p => ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y), 2, 5));
}

export function validSpace(s: Space) {
  const validShots = (a: Shot[]) => Array.isArray(a) && a.length <= 64 && a.every(p => p && Number.isFinite(p.x) && Number.isFinite(p.y));
  return [s.player,s.x,s.y,s.reload,s.enemyClock,s.grace].every(Number.isFinite) && Math.abs(s.direction) === 1
    && Array.isArray(s.aliens) && s.aliens.length > 0 && s.aliens.length <= 21 && s.aliens.every(i => integer(i, 0, 20))
    && validShots(s.shots) && validShots(s.bolts) && integer(s.wave, 1, Number.MAX_SAFE_INTEGER) && integer(s.lives, 0, 3);
}
