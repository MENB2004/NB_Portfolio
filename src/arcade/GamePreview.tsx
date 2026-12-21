import { useEffect, useRef } from 'react';
import type { GameId } from './catalog';
import { alienSprite, green, pink, purple, shipSprite, sprite } from './pixels';

function paint(ctx: CanvasRenderingContext2D, id: GameId) {
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  };
  const tile = (x: number, y: number, color: string) => {
    rect(x, y, 8, 8, color); rect(x + 1, y + 1, 6, 1, '#ffffff71');
  };
  const cross = (x: number, y: number, color: string) => {
    for (let i = 0; i < 5; i++) { rect(x + i * 2, y + i * 2, 3, 3, color); rect(x + (4 - i) * 2, y + i * 2, 3, 3, color); }
  };
  ctx.clearRect(0, 0, 192, 80);
  switch (id) {
    case 'snake':
      [[46,53],[55,53],[64,53],[64,44],[64,35],[73,35],[82,35],[91,35],[91,26],[91,17],[100,17],[109,17]].forEach(([x,y]) => tile(x,y,green));
      rect(114,18,2,2,'#18241d'); rect(132,17,5,9,pink); rect(130,19,9,5,pink);
      break;
    case 'tetris':
      [[49,55],[58,55],[67,55],[58,46],[76,55],[85,55],[85,46],[94,46]].forEach(([x,y],i) => tile(x,y,i < 4 ? purple : green));
      [[84,16],[93,16],[102,16],[102,25]].forEach(([x,y]) => tile(x,y,pink));
      [[112,55],[121,55],[130,55],[139,55]].forEach(([x,y]) => tile(x,y,'#7dcfe2'));
      rect(42,65,110,1,'#747285'); break;
    case 'pong':
      for (let y = 4; y < 77; y += 9) rect(95,y,2,4,'#65566c');
      rect(35,36,4,25,green); rect(153,11,4,25,pink);
      rect(110,28,3,3,'#726485'); rect(119,23,4,4,purple); rect(129,18,5,5,'#f7f3ff'); break;
    case 'space':
      for (let row = 0; row < 2; row++) for (let col = 0; col < 6; col++) sprite(ctx,alienSprite,38 + col * 20,11 + row * 14,row ? purple : pink);
      sprite(ctx,shipSprite,91,58,green,1.5); rect(97,46,2,6,green); break;
    case 'tictactoe':
      for (const x of [83,106]) rect(x,8,1,65,'#7a618e');
      for (const y of [28,51]) rect(61,y,67,1,'#7a618e');
      for (const [x,y] of [[67,12],[90,35],[113,58]]) cross(x,y,green);
      ctx.strokeStyle = pink; ctx.lineWidth = 2;
      for (const [x,y] of [[117,17],[71,63]]) { ctx.beginPath(); ctx.arc(x,y,5,0,Math.PI * 2); ctx.stroke(); }
      break;
    case 'memory':
      for (let i=0;i<8;i++) {
        const x=45+i%4*26,y=11+Math.floor(i/4)*29,open=i===1||i===6;
        rect(x,y,21,24,open ? pink : '#7f6497'); rect(x+1,y+1,19,22,open ? '#402438' : '#271e32');
        if(open) sprite(ctx,['.##.##.','#######','#######','.#####.','..###..','...#...'],x+7,y+9,pink);
        else rect(x+9,y+10,3,3,purple);
      }
      break;
    case 'breakout':
      for(let row=0;row<3;row++) for(let col=0;col<7;col++) {
        if(row===2 && col>2 && col<5) continue;
        rect(34+col*18,10+row*9,16,6,[pink,purple,'#8edcdf'][row]);
      }
      rect(102,42,3,3,'#786782'); rect(109,49,4,4,'#fbecff'); rect(98,64,32,4,green); break;
    case '2048':
      [2,4,8,16].forEach((value,i) => {
        const x=34+i*32,y=28-(i%2)*5;
        rect(x,y,28,28,[green,'#87d8dd',purple,pink][i]);
        ctx.font='bold 13px monospace'; ctx.textAlign='center'; ctx.fillStyle='#201627'; ctx.fillText(String(value),x+14,y+19);
      });
      break;
    case 'lights':
      for(let i=0;i<15;i++) {
        const x=55+i%5*17,y=15+Math.floor(i/5)*17, on=[2,6,7,8,12].includes(i);
        rect(x,y,14,14,on ? green : '#554763'); rect(x+2,y+2,10,10,on ? '#6ddca1' : '#241d2b');
      }
      break;
    case 'flappy':
      rect(102,0,16,24,purple); rect(100,20,20,4,'#e9ddfa');
      rect(102,52,16,28,purple); rect(100,52,20,4,'#e9ddfa');
      rect(144,0,16,38,pink); rect(142,34,20,4,'#e9ddfa');
      rect(144,64,16,16,pink);
      rect(52,33,14,10,green); rect(66,37,4,3,pink); rect(62,35,2,2,'#0c1610');
      rect(0,74,192,6,'#251e34'); rect(0,74,192,1,green);
      break;
    case 'dino':
      rect(0,62,192,2,'#50446b');
      rect(42,38,14,24,green); rect(51,41,2,2,'#0c1610');
      rect(112,44,11,18,pink); rect(109,50,17,12,pink);
      rect(146,24,18,7,purple); rect(143,21,5,3,'#e5d4ff'); rect(162,21,5,3,'#e5d4ff');
      break;
    case 'asteroids':
      ctx.strokeStyle = purple; ctx.lineWidth = 1.6;
      ctx.strokeRect(38,16,22,20);
      ctx.strokeStyle = pink;
      ctx.strokeRect(128,42,18,16);
      ctx.strokeRect(142,14,12,12);
      ctx.strokeStyle = green; ctx.beginPath(); ctx.moveTo(96,26); ctx.lineTo(86,52); ctx.lineTo(96,46); ctx.lineTo(106,52); ctx.closePath(); ctx.stroke();
      rect(95,18,3,3,'#fff5b8');
      break;
    case 'catcher':
      rect(60,18,3,11,green); rect(56,22,11,3,green);
      rect(128,28,8,6,purple); rect(130,26,4,10,purple);
      rect(94,14,10,10,pink);
      rect(76,62,40,8,green); rect(79,63,34,3,'#0e2418');
      break;
    case 'frogger':
      rect(0,4,192,12,'#163322'); rect(0,15,192,2,green);
      rect(28,24,30,10,pink); rect(116,24,34,10,pink);
      rect(64,40,38,10,purple); rect(142,40,28,10,purple);
      rect(88,58,14,14,green); rect(91,61,2,2,'#0c1610'); rect(97,61,2,2,'#0c1610');
      break;
    case 'mines':
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const x = 62 + c * 17, y = 8 + r * 17;
        const flag = r === 1 && c === 2, open = r === 0 || (r === 1 && c < 2);
        rect(x, y, 15, 15, open ? '#1d1826' : '#3a2f4d');
        if (flag) { rect(x + 6, y + 3, 2, 9, '#e9ddfa'); rect(x + 8, y + 3, 5, 5, pink); }
        else if (r === 1 && c === 1) { ctx.fillStyle = green; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillText('1', x + 7.5, y + 11.5); }
      }
      break;
    case 'simon':
      rect(62, 10, 32, 28, '#28a862');
      rect(98, 10, 32, 28, '#c9438f');
      rect(62, 42, 32, 28, '#8157d8');
      rect(98, 42, 32, 28, '#d49a3a');
      rect(87, 31, 18, 18, '#0c0a12');
      break;
    case 'whack':
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const x = 58 + c * 26, y = 9 + r * 22;
        rect(x, y, 22, 18, '#20192b');
        if (r === 1 && c === 1) { rect(x + 5, y + 4, 12, 10, green); rect(x + 8, y + 7, 2, 2, '#0c1610'); rect(x + 12, y + 7, 2, 2, '#0c1610'); }
        if (r === 0 && c === 2) { rect(x + 6, y + 4, 10, 10, pink); }
      }
      break;
    case 'reaction':
      ctx.strokeStyle = purple; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(96, 40, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = pink;
      ctx.beginPath(); ctx.arc(96, 40, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = green;
      ctx.beginPath(); ctx.arc(96, 40, 6, 0, Math.PI * 2); ctx.fill();
      break;
    case 'cipher':
      ['C','_','P','H','E','R'].forEach((ch, i) => {
        const x = 36 + i * 21;
        rect(x, 46, 15, 3, ch === '_' ? '#5c4d73' : green);
        if (ch !== '_') { ctx.fillStyle = '#f3edfc'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center'; ctx.fillText(ch, x + 7.5, 41); }
      });
      break;
    case 'connect4':
      rect(44, 10, 104, 60, '#2a203b');
      for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
        const cx = 56 + c * 16, cy = 20 + r * 14;
        const fill = (r === 3 && c < 3) || (r === 2 && c === 3) ? green : (r === 3 && c === 3) || (r === 2 && c === 2) ? pink : '#0c0a12';
        ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
      }
      break;
  }
}

export default function GamePreview({ id }: { id: GameId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const ctx = ref.current?.getContext('2d'); if (ctx) paint(ctx, id); }, [id]);
  return <canvas className="arc-preview" width={192} height={80} ref={ref} aria-hidden="true" />;
}
