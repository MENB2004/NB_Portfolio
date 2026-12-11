import assert from 'node:assert/strict';
import test from 'node:test';
import { canAdvance } from '../src/arcade/catalog.ts';
import { advance, control, levelTitle, newGame, nextRound, restore } from '../src/arcade/engine.ts';
import { flipCard, pickSquare } from '../src/arcade/boards.ts';
import { switchLamp } from '../src/arcade/lights.ts';
import { readProgress, saveProgress } from '../src/arcade/progress.ts';

const frame = (game, ms = 16) => advance(game, ms, new Set());

test('the original six save formats retain the active round and personal best', t => {
  const records = new Map();
  const previous = globalThis.window;
  globalThis.window = { localStorage: { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) } };
  t.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous; });
  for (const id of ['snake','tetris','pong','space','tictactoe','memory']) {
    const legacy = newGame(id);
    delete legacy.level;
    delete legacy.gates;
    legacy.score = 20;
    records.set('nived.arcade.v1.' + id, JSON.stringify({ best: 300, round: legacy }));
    const record = readProgress(id), round = restore(id, record.round);
    assert.ok(round); assert.equal(round.score, 20);
    if (id === 'snake') assert.deepEqual(round.gates, []);
    if (['pong','tictactoe','memory'].includes(id)) assert.equal(round.level, 1);
    assert.equal(saveProgress(round, 20), 300);
  }
});

test('completed legacy rounds continue at level two, while losses and final boards start fresh', () => {
  for (const [id, result] of [['pong','You win'], ['tictactoe','Draw'], ['memory','All pairs matched']]) {
    assert.ok(canAdvance({ id, result }));
    assert.equal(canAdvance({ id, level: 3, result }), false);
    assert.equal(canAdvance({ id, level: 1, result: 'Game over' }), false);
  }
});

test('Snake adds gates away from the player and food, and the gates stop the snake', () => {
  const s = newGame('snake'); s.score = 30; s.food = s.body[0] + 1;
  frame(s,170);
  assert.equal(levelTitle(s),'Level 2'); assert.ok(s.gates.length > 0);
  assert.ok(s.gates.every(i => !s.body.includes(i) && i !== s.food));
  const gate = s.gates[0]; s.body = [gate-1,gate-2,gate-3]; s.direction = 'right';
  frame(s,170); assert.equal(s.result,'Game over');
});

test('the eighth Tetris line raises one row with a playable gap', () => {
  const s = newGame('tetris'); s.rows = 7; s.kind = 0; s.x = 3; s.rotation = 0;
  s.board[19] = [1,1,1,0,0,0,0,1,1,1];
  control(s,'action');
  assert.equal(s.rows,8); assert.equal(s.board.length,20);
  assert.equal(s.board[19].filter(v => v === 8).length,9);
  assert.ok(restore('tetris',s)); assert.equal(s.result,'');
});

test('Pong carries the match score into faster opponents', () => {
  const s = newGame('pong'); s.you = 4; s.serve = 0; s.x = 325; s.vx = 110;
  frame(s); assert.ok(canAdvance(s));
  const next = nextRound(s); assert.equal(next.level,2); assert.equal(next.you,0); assert.equal(next.score,s.score);
  const first = newGame('pong');
  for (const game of [first,next]) { game.cpu=30; game.y=120; game.vx=110; game.serve=0; frame(game); }
  assert.ok(next.cpu>first.cpu);
});

test('Invaders enters a staggered formation and later fires from two distinct columns', () => {
  const s = newGame('space'); s.aliens=[0]; s.shots=[{x:s.x,y:s.y+3}]; frame(s);
  assert.equal(s.wave,2);
  s.aliens=[7]; s.shots=[{x:s.x+12,y:s.y+20}]; frame(s);
  assert.equal(s.wave,3); s.enemyClock=0; frame(s);
  assert.equal(s.bolts.length,2); assert.notEqual(s.bolts[0].x,s.bolts[1].x);
});

test('winning or drawing advances Tic-Tac-Toe, and the final opponent cannot lose', () => {
  const s = newGame('tictactoe'); s.squares=['X','X','','O','O','','','',''];
  pickSquare(s,2); assert.ok(canAdvance(s));
  const intermediate = nextRound(s); assert.equal(intermediate.level,2);
  intermediate.squares=['X','O','X','X','O','O','O','X','']; pickSquare(intermediate,8);
  const final = nextRound(intermediate); assert.equal(final.level,3);
  function playEveryHumanMove(game) {
    for(let i=0;i<9;i++) {
      if(game.squares[i]) continue;
      const move=structuredClone(game); pickSquare(move,i); assert.notEqual(move.result,'You win');
      if(!move.result) frame(move,400);
      if(!move.result) playEveryHumanMove(move);
    }
  }
  playEveryHumanMove(final);
});

test('Memory Match grows from eight to ten to twelve pairs and carries earned points', () => {
  let game = newGame('memory');
  for(const pairs of [8,10,12]) {
    assert.equal(game.deck.length,pairs*2); assert.ok(restore('memory',game));
    for(let value=0;value<pairs;value++) game.deck.forEach((v,i)=>{ if(v===value) flipCard(game,i); });
    assert.equal(game.result,'All pairs matched');
    if(pairs===12) { assert.equal(canAdvance(game),false); break; }
    const next=nextRound(game); assert.equal(next.score,game.score); game=next;
  }
});

test('Breakout rebounds, clears a wall, introduces armored bricks and ends on the last miss', () => {
  const s=newGame('breakout'); control(s,'action'); assert.equal(s.launched,true);
  s.bricks.fill(0); s.bricks[0]=1; Object.assign(s,{x:24,y:30,vx:0,vy:-120});
  frame(s,20); assert.equal(s.result,'Wall cleared'); assert.ok(s.vy>0);
  const next=nextRound(s); assert.equal(next.level,2); assert.ok(next.bricks.includes(2));
  Object.assign(next,{lives:1,launched:true,x:90,y:197,vy:100}); frame(next);
  assert.equal(next.result,'Game over'); assert.equal(canAdvance(next),false);
});

test('2048 merges each pair once, ignores a stationary move, and detects wins and losses', () => {
  const s=newGame('2048'); s.tiles=[2,2,2,2,...Array(12).fill(0)]; control(s,'left');
  assert.deepEqual(s.tiles.slice(0,2),[4,4]); assert.equal(s.score,8);
  s.tiles=[2,...Array(15).fill(0)]; control(s,'up'); assert.equal(s.tiles.filter(Boolean).length,1);
  s.tiles=[1024,1024,...Array(14).fill(0)]; control(s,'right'); assert.equal(s.result,'2048 reached');
  const full=newGame('2048'); full.tiles=[2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2];
  control(full,'left'); assert.equal(full.result,'No moves left');
});

test('every Lights Out size can be solved with legal presses', () => {
  let s=newGame('lights');
  for(const moves of [[0,4,7],[1,4,7,9,14],[0,3,6,12,17,21,23]]) {
    assert.ok(s.lamps.some(Boolean)); assert.equal(s.lamps.length,(s.level+2)**2);
    for(const i of moves) switchLamp(s,i);
    assert.equal(s.result,'Lights out'); assert.equal(s.lamps.some(Boolean),false);
    if(s.level<3) { const next=nextRound(s); assert.equal(next.score,s.score); s=next; }
    else assert.equal(canAdvance(s),false);
  }
});
