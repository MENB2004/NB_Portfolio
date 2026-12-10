// Living portrait: one photo on a soft, stretchy WebGL sheet.
// Only one picture is ever on screen. Extra expression pictures are optional:
// drop files named in EXPRESSIONS into /public/portrait/ and they are picked up automatically.

const BASE = '/portrait/';
export const EXPRESSIONS = [
  'closed', 'half', 'shock', 'ouch', 'scared', 'scrunch', 'dizzy', 'angry', 'cry',
  'hearts', 'grin', 'deadpan', 'wind', 'sick',
];
const portraitFiles = Object.keys(import.meta.glob('/public/portrait/*.png', { query: '?url' }));
const availableExpressions = EXPRESSIONS.filter(name => portraitFiles.includes('/public/portrait/' + name + '.png'));

const OVER = 1.7, N = 72, M = N + 1, SPAN = OVER / N, ORIGIN = 0.5 - OVER / 2;
const WOBBLE = 2.3 * 2 * Math.PI, REACH = 0.085 / SPAN, C = REACH * WOBBLE;
const GAMMA = 2 * 0.28 * WOBBLE, NU = 0.2 * C, H = 1 / 240; // fixed physics step

const VS = `attribute vec2 a, d; attribute float s; varying vec2 vUv; varying float vS;
uniform vec2 lean, tilt; uniform float overS;
void main(){
  vUv = a; vS = s;
  vec2 c = (a - vec2(.5,.5)) / vec2(.3,.36);
  float depth = max(0., 1. - dot(c,c));          // fake head volume: centre moves most
  vec2 p = a + d + lean + tilt * depth;
  gl_Position = vec4(vec2(p.x-.5, .5-p.y)*2./overS, 0., 1.);
}`;
const FS = `precision highp float; varying vec2 vUv; varying float vS;
uniform sampler2D faceA, faceB; uniform float fade;
void main(){
  if(vUv.x<0.||vUv.y<0.||vUv.x>1.||vUv.y>1.){ gl_FragColor = vec4(0.); return; }
  vec4 c = mix(texture2D(faceA,vUv), texture2D(faceB,vUv), fade);
  if(c.a<.004){ gl_FragColor = vec4(0.); return; }
  gl_FragColor = vec4(c.rgb*vS, c.a);
}`;

type Hold = { u: number; v: number; list: number[][]; px: number; py: number };

export function startPortrait(wrap: HTMLElement, canvas: HTMLCanvasElement, fallback: HTMLImageElement): () => void {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return () => {};
  let disposed = false;

  const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram()!;
  const vertexShader = sh(gl.VERTEX_SHADER, VS), fragmentShader = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(pr, vertexShader); gl.attachShader(pr, fragmentShader);
  gl.linkProgram(pr); gl.useProgram(pr);
  const U = (n: string) => gl.getUniformLocation(pr, n);
  gl.uniform1f(U('overS'), OVER); gl.uniform1i(U('faceA'), 0); gl.uniform1i(U('faceB'), 1);

  // ---- the sheet: damped wave equation on node displacement ----
  const count = M * M;
  const ux = new Float32Array(count), uy = new Float32Array(count), vx = new Float32Array(count), vy = new Float32Array(count);
  const rest = new Float32Array(count * 2), dyn = new Float32Array(count * 3);
  const sx = new Float32Array(count), sy = new Float32Array(count), restX = new Float32Array(count), restY = new Float32Array(count);
  for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++) { rest[k++] = ORIGIN + i * SPAN; rest[k++] = ORIGIN + j * SPAN; }
  for (let k = 0; k < count; k++) { restX[k] = rest[k * 2]; restY[k] = rest[k * 2 + 1]; }
  const idx = new Uint16Array(N * N * 6);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * M + i, b = a + 1, c = a + M, d = c + 1; idx.set([a, c, b, b, c, d], k); k += 6; }
  const restBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, restBuffer); gl.bufferData(gl.ARRAY_BUFFER, rest, gl.STATIC_DRAW);
  const aa = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(aa); gl.vertexAttribPointer(aa, 2, gl.FLOAT, false, 0, 0);
  const dynBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf); gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW);
  const ad = gl.getAttribLocation(pr, 'd'), as = gl.getAttribLocation(pr, 's');
  gl.enableVertexAttribArray(ad); gl.vertexAttribPointer(ad, 2, gl.FLOAT, false, 12, 0);
  gl.enableVertexAttribArray(as); gl.vertexAttribPointer(as, 1, gl.FLOAT, false, 12, 8);
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

  let brush: Hold | null = null;
  function takeHold(u: number, v: number, radius = 0.18) {
    const list: number[][] = [];
    for (let k = 0; k < count; k++) {
      const dx = rest[k * 2] + ux[k] - u, dy = rest[k * 2 + 1] + uy[k] - v, w = Math.exp(-(dx * dx + dy * dy) / (radius * radius));
      if (w > 0.02) list.push([k, w, ux[k], uy[k]]);
    }
    brush = { u, v, list, px: 0, py: 0 };
  }
  function poke(u: number, v: number, dx: number, dy: number, radius = 0.09) {
    for (let k = 0; k < count; k++) {
      const ax = rest[k * 2] - u, ay = rest[k * 2 + 1] - v, w = Math.exp(-(ax * ax + ay * ay) / (radius * radius));
      vx[k] += dx * w; vy[k] += dy * w;
    }
  }
  function step(dt: number) {
    const c2 = C * C, wo2 = WOBBLE * WOBBLE;
    for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) {
      const k = j * M + i, l = k - 1, r = k + 1, t = k - M, b = k + M;
      const lx = ux[l] + ux[r] + ux[t] + ux[b] - 4 * ux[k], ly = uy[l] + uy[r] + uy[t] + uy[b] - 4 * uy[k];
      const lvx = vx[l] + vx[r] + vx[t] + vx[b] - 4 * vx[k], lvy = vy[l] + vy[r] + vy[t] + vy[b] - 4 * vy[k];
      vx[k] += (c2 * lx - wo2 * ux[k] - GAMMA * vx[k] + NU * lvx) * dt;
      vy[k] += (c2 * ly - wo2 * uy[k] - GAMMA * vy[k] + NU * lvy) * dt;
    }
    if (brush) for (const [k, w, u0, v0] of brush.list) {
      const K = 3000 * w, D = 90 * w;
      vx[k] += ((u0 + brush.px * w - ux[k]) * K - vx[k] * D) * dt;
      vy[k] += ((v0 + brush.py * w - uy[k]) * K - vy[k] * D) * dt;
    }
    for (let k = 0; k < count; k++) { ux[k] += vx[k] * dt; uy[k] += vy[k] * dt; }
  }
  // The sheet must never fold: every row and column is forced back into order with a minimum gap.
  const GAP = SPAN * 0.34, lA = new Float32Array(M), lB = new Float32Array(M), lP = new Float32Array(M);
  function order(start: number, stride: number, field: Float32Array, base: Float32Array) {
    for (let i = 0; i < M; i++) { const k = start + i * stride; lP[i] = base[k] + field[k]; }
    lA[0] = lP[0]; for (let i = 1; i < M; i++) lA[i] = Math.max(lP[i], lA[i - 1] + GAP);
    lB[N] = lP[N]; for (let i = N - 1; i >= 0; i--) lB[i] = Math.min(lP[i], lB[i + 1] - GAP);
    for (let i = 0; i < M; i++) { const k = start + i * stride; field[k] = (lA[i] + lB[i]) / 2 - base[k]; }
  }
  function untangle() {
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < M; j++) order(j * M, 1, sx, restX);
      for (let i = 0; i < M; i++) order(i, M, sy, restY);
    }
  }

  // ---- pictures (only one on screen; crossfade 70ms at most) ----
  const tex: Record<string, WebGLTexture> = {};
  let alphaMap: Uint8ClampedArray | null = null;
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const load = (name: string) => new Promise<HTMLImageElement | null>((res) => {
    const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = `${BASE}${name}.png`;
  });
  async function take(name: string) {
    const img = await load(name); if (!img || disposed) return;
    const t = gl!.createTexture()!; gl!.activeTexture(gl!.TEXTURE5); gl!.bindTexture(gl!.TEXTURE_2D, t);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, img);
    for (const [p, v] of [[gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE], [gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE], [gl!.TEXTURE_MIN_FILTER, gl!.LINEAR], [gl!.TEXTURE_MAG_FILTER, gl!.LINEAR]]) gl!.texParameteri(gl!.TEXTURE_2D, p, v);
    tex[name] = t;
    if (name === 'rest') {
      const a = document.createElement('canvas'); a.width = a.height = 128;
      const ac = a.getContext('2d', { willReadFrequently: true })!; ac.drawImage(img, 0, 0, 128, 128);
      alphaMap = ac.getImageData(0, 0, 128, 128).data;
    }
  }

  // ---- state ----
  let ready = false, visible = true, raf = 0, last = performance.now(), simLeft = 0;
  let pu = 0.5, pv = 0.5, mx = 0, my = 0, awake = false, onHead = false;
  let pressed = false, downAt = 0, speed = 0, shake = 0, lastX = 0, lastY = 0;
  let mood: string | null = null, moodUntil = 0, contactHover = false, pulls: number[] = [];
  let faceA = 'rest', faceB = 'rest', fadeT = 0, nextBlink = 0, blinkUntil = 0;
  let leanX = 0, leanY = 0, lvX = 0, lvY = 0, tiltX = 0, tiltY = 0;

  const toUv = (x: number, y: number) => { const r = canvas.getBoundingClientRect(); return [((x - r.left) / r.width - 0.5) * OVER + 0.5, ((y - r.top) / r.height - 0.5) * OVER + 0.5]; };
  const solid = (u: number, v: number) => !!alphaMap && u >= 0 && v >= 0 && u < 1 && v < 1 && alphaMap[((v * 128 | 0) * 128 + (u * 128 | 0)) * 4 + 3] > 40;
  const show = (n: string, now: number) => {
    if (!tex[n] || n === faceB) return;
    faceA = (now - fadeT) / 70 > 0.5 ? faceB : faceA; faceB = n; fadeT = now;
  };

  const onMove = (e: PointerEvent) => {
    if (!visible || !ready) return;
    const now = performance.now(), dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY; mx = e.clientX; my = e.clientY;
    [pu, pv] = toUv(mx, my); speed += Math.hypot(dx, dy) * 0.004;
    if (!awake) { awake = true; nextBlink = now + 1600; }
    onHead = solid(pu, pv);
    wrap.style.cursor = pressed ? 'grabbing' : onHead ? 'grab' : '';
    if (onHead && !pressed) poke(pu, pv, dx * 0.00007, dy * 0.00007, 0.06);
    if (pressed && brush) {
      let px = pu - brush.u, py = pv - brush.v; const L = Math.hypot(px, py), lim = 0.065;
      if (L > 0) { const k = lim * (1 - Math.exp(-L / lim)) / L; px *= k; py *= k; }
      brush.px = px; brush.py = py;
    }
  };
  const onDown = (e: PointerEvent) => {
    const [u, v] = toUv(e.clientX, e.clientY); if (!solid(u, v)) return;
    pressed = true; downAt = performance.now(); takeHold(u, v); mood = null;
    wrap.setPointerCapture(e.pointerId); e.preventDefault();
  };
  const onUp = () => {
    if (!pressed || !brush) return;
    const now = performance.now(), L = Math.hypot(brush.px, brush.py);
    const [du, dv] = [brush.u, brush.v]; pressed = false; brush = null; wrap.style.cursor = onHead ? 'grab' : '';
    if (L < 0.015 && now - downAt < 380) { mood = 'ouch'; moodUntil = now + 900; poke(du, dv, 0, 0.14, 0.05); return; }
    pulls = pulls.filter((t) => now - t < 14000); pulls.push(now);
    const n = pulls.length;
    mood = n >= 8 ? 'cry' : n >= 5 ? 'angry' : L > 0.055 ? 'dizzy' : L > 0.03 ? 'scrunch' : 'deadpan';
    moodUntil = now + (n >= 5 ? 2600 : 700 + L * 2800);
  };
  const hoverOn = () => { contactHover = true; }, hoverOff = () => { contactHover = false; mood = 'grin'; moodUntil = performance.now() + 700; };
  const contactBtns = Array.from(document.querySelectorAll('.contact-btn'));
  contactBtns.forEach((b) => { b.addEventListener('pointerenter', hoverOn); b.addEventListener('pointerleave', hoverOff); });
  addEventListener('pointermove', onMove); wrap.addEventListener('pointerdown', onDown);
  addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) { cancelAnimationFrame(raf); raf = 0; }
    else if (ready && !raf && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }); io.observe(wrap);
  const ro = new ResizeObserver(() => {
    const r = Math.min(devicePixelRatio || 1, 2), b = canvas.getBoundingClientRect();
    canvas.width = b.width * r; canvas.height = b.height * r; gl.viewport(0, 0, canvas.width, canvas.height);
  }); ro.observe(canvas);

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.04, (now - last) / 1000); last = now;
    if (!ready || !visible) return;
    speed *= Math.exp(-dt * 6); shake += ((speed > 1.5 ? 1 : 0) - shake) * (1 - Math.exp(-dt * (speed > 1.5 ? 1.2 : 0.9)));

    // which picture: pulled > mood > contact hover > shake > blink > rest
    const pull = brush ? Math.hypot(brush.px, brush.py) : 0;
    let want = 'rest';
    if (pressed) want = pull > 0.055 ? 'scared' : pull > 0.03 ? 'ouch' : 'shock';
    else if (mood && now < moodUntil) want = mood;
    else if (contactHover) want = 'hearts';
    else if (shake > 0.55) want = shake > 0.92 ? 'sick' : 'wind';
    else if (!awake) want = 'closed';
    else {
      if (now > nextBlink) { blinkUntil = now + 120; nextBlink = now + 2200 + Math.random() * 3400; }
      if (now < blinkUntil) want = 'closed';
    }
    show(want, now);

    // head leans toward the pull / cursor; tilt fakes turning the head in 3D
    const tx = pressed && brush ? brush.px * 0.2 : awake ? Math.max(-0.008, Math.min(0.008, (pu - 0.5) * 0.005)) : 0;
    const ty = pressed && brush ? brush.py * 0.2 : awake ? Math.max(-0.006, Math.min(0.006, (pv - 0.5) * 0.0035)) : 0;
    lvX += ((tx + Math.sin(now * 0.0009) * 0.0012 - leanX) * 70 - lvX * 8) * dt; leanX += lvX * dt;
    lvY += ((ty + Math.sin(now * 0.0013) * 0.0018 - leanY) * 70 - lvY * 8) * dt; leanY += lvY * dt;
    const k = 1 - Math.exp(-dt * 6);
    tiltX += ((awake ? Math.max(-1, Math.min(1, (pu - 0.5) * 1.4)) * 0.012 : 0) - tiltX) * k;
    tiltY += ((awake ? Math.max(-1, Math.min(1, (pv - 0.5) * 1.4)) * 0.008 : 0) - tiltY) * k;

    simLeft += dt; let steps = 0;
    while (simLeft >= H && steps < 9) { step(H); simLeft -= H; steps++; }
    if (steps === 9) simLeft = 0;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const n = j * M + i, edge = i === 0 || j === 0 || i === N || j === N;
      sx[n] = edge ? ux[n] : (ux[n] * 4 + ux[n - 1] + ux[n + 1] + ux[n - M] + ux[n + M]) / 8;
      sy[n] = edge ? uy[n] : (uy[n] * 4 + uy[n - 1] + uy[n + 1] + uy[n - M] + uy[n + M]) / 8;
    }
    untangle();
    for (let n = 0, o = 0; n < count; n++) {
      dyn[o++] = sx[n]; dyn[o++] = sy[n];
      const r = n % M, c = (n / M) | 0; let s = 1;
      if (r > 0 && r < N && c > 0 && c < N) s = Math.max(0.93, Math.min(1.07, 1 - ((sx[n + 1] - sx[n - 1]) + (sy[n + M] - sy[n - M])) * 1.0));
      dyn[o++] = s;
    }
    gl!.bindBuffer(gl!.ARRAY_BUFFER, dynBuf); gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, dyn);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.activeTexture(gl!.TEXTURE0); gl!.bindTexture(gl!.TEXTURE_2D, tex[faceA] || tex.rest);
    gl!.activeTexture(gl!.TEXTURE1); gl!.bindTexture(gl!.TEXTURE_2D, tex[faceB] || tex.rest);
    gl!.uniform1f(U('fade'), Math.min(1, (now - fadeT) / 70));
    gl!.uniform2f(U('lean'), leanX, leanY); gl!.uniform2f(U('tilt'), tiltX, tiltY);
    gl!.drawElements(gl!.TRIANGLES, idx.length, gl!.UNSIGNED_SHORT, 0);
  }

  (async () => {
    await take('rest'); if (!tex.rest || disposed) return;
    fallback.style.visibility = 'hidden'; ready = true;
    if (visible) raf = requestAnimationFrame(frame);
    await Promise.all(availableExpressions.map(take));
  })();

  return () => {
    disposed = true;
    fallback.style.removeProperty('visibility');
    cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
    Object.values(tex).forEach(texture => gl.deleteTexture(texture));
    gl.deleteBuffer(restBuffer); gl.deleteBuffer(dynBuf); gl.deleteBuffer(indexBuffer);
    gl.deleteProgram(pr); gl.deleteShader(vertexShader); gl.deleteShader(fragmentShader);
    removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
    wrap.removeEventListener('pointerdown', onDown);
    contactBtns.forEach((b) => { b.removeEventListener('pointerenter', hoverOn); b.removeEventListener('pointerleave', hoverOff); });
  };
}
