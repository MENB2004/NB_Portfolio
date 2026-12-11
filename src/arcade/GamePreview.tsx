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
  }
}

export default function GamePreview({ id }: { id: GameId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const ctx = ref.current?.getContext('2d'); if (ctx) paint(ctx, id); }, [id]);
  return <canvas className="arc-preview" width={192} height={80} ref={ref} aria-hidden="true" />;
}
