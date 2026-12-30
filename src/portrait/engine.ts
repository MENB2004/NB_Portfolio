// Living portrait engine for Nived B.
// Renders one picture at a time on a soft, stretchy WebGL sheet (N = 72, fixed 1/240s step,
// anti-fold untangle pass).
// - When aligned gaze/blink/expression PNGs are present in /public/portrait/, it swaps whole
//   pictures with a <= 70ms crossfade.
// - When only /public/portrait/rest.png is present, it builds a seamless in-memory sclera base
//   and moves Nived's real untouched irises rigidly behind the quadratic almond eyelid curves
//   inside the exact same WebGL draw call, with:
//     * Natural autonomous eye movement (for mobile & idle desktop)
//     * Smooth skin-matched eyelid blinking (sampled from lit under-eye skin)
//     * Expressive open-mouth "O / OUCH" reaction when clicking, tapping, or stretching the face

import {
  emitAvatarReaction,
  getAvatarLipShape,
  getAvatarMood,
  getAvatarSpeaking,
  subscribeAvatarLipShape,
  subscribeAvatarMood,
  subscribeAvatarSpeaking,
  type LipShape,
} from './avatarEvents';

const BASE = '/portrait/';
const DRAG_LIMIT = 0.085;
const RUB_STRENGTH = 0.00012;
const IDLE_MIN_MS = 30000;
const IDLE_SPAN_MS = 15000;
const AUTO_GAZE_DELAY_MS = 2200;

const OVER = 1.7;
const N = 72;
const M = N + 1;
const SPAN = OVER / N;
const ORIGIN = 0.5 - OVER / 2;
const WOBBLE = 2.3 * 2 * Math.PI;
const REACH = 0.085 / SPAN;
const C = REACH * WOBBLE;
const GAMMA = 2 * 0.24 * WOBBLE;
const NU = 0.2 * C;
const H = 1 / 240;

// Exact pixel-measured landmarks for /public/portrait/rest.png (1280 x 1280, top-left origin)
const IMG_SIZE = 1280;
interface EyeSpec {
  x0: number; x1: number; xc: number; hw: number;
  icx: number; icy: number; rx: number; ry: number;
  baseOx: number;
  // Monotonic superellipse eyelid: y = y0 + sign * A * |t|^p + skew * t  (zero polynomial wobble)
  tY0: number; tA: number; tP: number; tSkew: number;
  bY0: number; bA: number; bP: number; bSkew: number;
  shiftLeft: number; shiftRight: number; shiftUp: number; shiftDown: number;
}
const EYE_LEFT: EyeSpec = {
  x0: 469.0, x1: 589.0, xc: 529.0, hw: 60.0,
  icx: 546.0, icy: 730.2, rx: 33.0, ry: 33.4,
  baseOx: -10.0,
  tY0: 706.318, tA: 38.479, tP: 5.0, tSkew: 0.511,
  bY0: 766.459, bA: 19.542, bP: 4.956, bSkew: 1.397,
  shiftLeft: 14, shiftRight: 14, shiftUp: 3, shiftDown: 4,
};
const EYE_RIGHT: EyeSpec = {
  x0: 705.0, x1: 824.0, xc: 764.5, hw: 59.5,
  icx: 745.1, icy: 730.1, rx: 31.8, ry: 33.0,
  baseOx: 10.0,
  tY0: 708.634, tA: 36.537, tP: 5.0, tSkew: 0.706,
  bY0: 765.53, bA: 18.101, bP: 4.312, bSkew: -1.18,
  shiftLeft: 14, shiftRight: 14, shiftUp: 3, shiftDown: 4,
};

// Measured exact mouth seam on rest.png (x=540..740, center=642, seam y=944.5)
const MOUTH_CX = 642.0;
const MOUTH_CY = 944.5;
const MOUTH_HW = 94.0;

const SPOT = {
  nose: [0.506, 0.656] as const,
  brow: [0.5, 0.47] as const,
  cheekR: [0.64, 0.645] as const,
  cheekL: [0.365, 0.645] as const,
  mouth: [0.502, 0.738] as const,
};

const RING = ['e', 'ene', 'ne', 'nne', 'n', 'nnw', 'nw', 'wnw', 'w', 'wsw', 'sw', 'ssw', 's', 'sse', 'se', 'ese'] as const;
const EYEFILE: Record<string, string> = {
  e: 'right', ene: 'ene', ne: 'upright', nne: 'nne', n: 'up', nnw: 'nnw', nw: 'wnw', wnw: 'wnw',
  w: 'left', wsw: 'wsw', sw: 'downleft', ssw: 'ssw', s: 'down', sse: 'sse', se: 'downright', ese: 'ese',
  half: 'half', closed: 'closed',
};
const GAZE_RING_INDEX: Record<string, string> = Object.fromEntries(
  RING.map((dir, i) => [dir, 'gaze-' + String(i).padStart(2, '0')]),
);
const HAIRS = ['pink', 'blue', 'blonde'] as const;

const portraitFiles = Object.keys(import.meta.glob('/public/portrait/*.png', { query: '?url' }));
const availableFiles = new Set(
  portraitFiles.map(path => path.slice('/public/portrait/'.length, -4)),
);

const VS = `attribute vec2 a, d; attribute float s;
varying vec2 vUv; varying float vS;
uniform vec2 lean, tilt; uniform float overS;
void main(){
  vUv = a; vS = s;
  vec2 c = (a - vec2(0.5, 0.52)) / vec2(0.3, 0.36);
  float depth = max(0.0, 1.0 - dot(c, c));
  vec2 p = a + d + lean + tilt * depth;
  gl_Position = vec4(vec2(p.x - 0.5, 0.5 - p.y) * 2.0 / overS, 0.0, 1.0);
}`;

const FS = `precision highp float;
varying vec2 vUv; varying float vS;
uniform sampler2D faceA, faceB, irisTex;
uniform float fade, eyeRig, blinkVal, mouthOpen;
uniform vec2 gazeL, gazeR;
uniform vec3 lidColL, lidColR;

float lidTop(float t, float y0, float a, float p, float skew) {
  return y0 + a * pow(max(0.0001, abs(t)), p) + skew * t;
}

float lidBot(float t, float y0, float a, float p, float skew) {
  return y0 - a * pow(max(0.0001, abs(t)), p) + skew * t;
}

float eyeMask(vec2 uv, float x0, float x1, float xc, float hw, float tY0, float tA, float tP, float tSkew, float bY0, float bA, float bP, float bSkew) {
  float px = uv.x * 1280.0;
  float py = uv.y * 1280.0;
  if (px < x0 - 1.5 || px > x1 + 1.5 || py < 698.0 || py > 774.0) return 0.0;
  float t = (px - xc) / hw;
  float yt = lidTop(t, tY0, tA, tP, tSkew);
  float yb = lidBot(t, bY0, bA, bP, bSkew);
  float mx = smoothstep(x0 - 1.3, x0 + 0.5, px) * (1.0 - smoothstep(x1 - 0.5, x1 + 1.3, px));
  float my = smoothstep(yt - 1.0, yt + 0.8, py) * (1.0 - smoothstep(yb - 0.6, yb + 1.2, py));
  return mx * my;
}

vec4 drawEye(
  vec4 col, vec2 uv, vec2 shift, vec2 irisCenter, vec2 irisR, float mask,
  float xc, float hw, float tY0, float tA, float tP, float tSkew, float bY0, float bA, float bP, float bSkew,
  vec3 lidCol
) {
  if (mask < 0.004) return col;
  float px = uv.x * 1280.0;
  float py = uv.y * 1280.0;
  float t = (px - xc) / hw;
  float yt = lidTop(t, tY0, tA, tP, tSkew);
  float yb = lidBot(t, bY0, bA, bP, bSkew);

  vec2 suv = uv - shift;
  vec2 delta = (suv - irisCenter) * 1280.0;
  float d = length(vec2(delta.x / irisR.x, delta.y / irisR.y));
  float ia = 1.0 - smoothstep(0.94, 1.0, d);
  vec4 ic = texture2D(irisTex, suv);

  // Re-apply subtle upper eyelid cast shadow on top edge of shifted iris so it sits inside the socket naturally
  float ny = clamp((py - yt) / max(1.0, yb - yt), 0.0, 1.0);
  float irisShade = mix(0.72, 1.0, clamp(ny / 0.22, 0.0, 1.0));
  vec3 eyeRgb = mix(col.rgb, ic.rgb * irisShade, ia);

  if (blinkVal > 0.01) {
    float upperY = mix(yt, yb + 0.5, blinkVal);
    float lidAmt = 1.0 - smoothstep(upperY - 1.8, upperY + 1.2, py);

    // 3D convex eyelid shading matching Nived's skin tone (no dark dimming or flat patch)
    float lny = clamp((py - yt) / max(1.0, upperY - yt), 0.0, 1.0);
    float dome = (0.76 + 0.26 * sin(lny * 3.14159)) * (0.85 + 0.15 * clamp(1.0 - t * t, 0.0, 1.0));
    vec3 skinRgb = lidCol * dome * col.a;
    eyeRgb = mix(eyeRgb, skinRgb, lidAmt);

    // Crisp curved upper eyelash hugging the descending lid, tapering cleanly into both corners
    float edgeFade = clamp((1.0 - abs(t)) / 0.15, 0.0, 1.0);
    float lash = (1.0 - smoothstep(1.0, 3.2, abs(py - (upperY - 0.5)))) * smoothstep(0.10, 0.40, blinkVal) * edgeFade;
    eyeRgb = mix(eyeRgb, vec3(0.055, 0.027, 0.02) * col.a, lash * 0.88);
  }
  return vec4(mix(col.rgb, eyeRgb, mask), col.a);
}

void main() {
  if (vUv.x < 0.0 || vUv.y < 0.0 || vUv.x > 1.0 || vUv.y > 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 uv = vUv;
  float mouthMask = 0.0;
  float cavityShade = 0.0;
  vec3 cavityCol = vec3(0.0);

  // Expressive mouth parting while clicking, tapping, or stretching the face
  if (eyeRig > 0.5 && mouthOpen > 0.008) {
    float px = vUv.x * 1280.0;
    float py = vUv.y * 1280.0;
    float dx = (px - ${MOUTH_CX.toFixed(1)}) / ${MOUTH_HW.toFixed(1)};
    float seamCurve = -12.0 * dx * dx;
    float dy = py - (${MOUTH_CY.toFixed(1)} + seamCurve);
    float openH = 4.0 + mouthOpen * 30.0;
    float halfW = mix(0.84, 0.62, mouthOpen * 0.65);

    // Inside ellipse of the opening mouth cavity
    float rx = dx / halfW;
    float ry = dy / openH;
    float ell = rx * rx + ry * ry;

    if (ell < 1.0) {
      mouthMask = 1.0 - smoothstep(0.68, 1.0, ell);
      // Warm deep mouth interior
      float depth = clamp(1.0 - ell * 0.75, 0.0, 1.0);
      cavityCol = mix(vec3(0.14, 0.025, 0.03), vec3(0.32, 0.065, 0.07), depth);

      // Subtle ivory upper teeth arc near top rim
      float teethY = (dy + openH * 0.62) / (openH * 0.34);
      float teethBand = (1.0 - smoothstep(0.45, 1.0, abs(teethY))) * (1.0 - smoothstep(0.58, 0.86, abs(rx)));
      float teethFade = smoothstep(0.18, 0.55, mouthOpen) * (1.0 - smoothstep(0.0, 0.16, dy));
      cavityCol = mix(cavityCol, vec3(0.90, 0.84, 0.79), clamp(teethBand * teethFade * 0.82, 0.0, 1.0));

      // Rounded warm coral tongue nestled at bottom of mouth
      vec2 tPos = vec2(rx * 1.15, (dy - openH * 0.58) / (openH * 0.55));
      float tongue = (1.0 - smoothstep(0.55, 1.0, dot(tPos, tPos))) * smoothstep(0.22, 0.65, mouthOpen);
      cavityCol = mix(cavityCol, vec3(0.76, 0.25, 0.27), tongue * 0.88);
      cavityShade = 1.0;
    }

    // Gently push the real rendered upper lip up & lower lip down around the seam
    float envX = max(0.0, 1.0 - dx * dx);
    float envY = exp(-(dy * dy) / (2.0 * 44.0 * 44.0));
    float push = envX * envY * openH * 0.78;
    float signY = dy >= 0.0 ? 1.0 : -1.0;
    uv.y -= (signY * push) / 1280.0;
  }

  vec4 c = mix(texture2D(faceA, uv), texture2D(faceB, uv), fade);
  if (c.a < 0.004) {
    gl_FragColor = vec4(0.0);
    return;
  }

  if (eyeRig > 0.5) {
    float mL = eyeMask(vUv, ${EYE_LEFT.x0.toFixed(1)}, ${EYE_LEFT.x1.toFixed(1)}, ${EYE_LEFT.xc.toFixed(1)}, ${EYE_LEFT.hw.toFixed(1)}, ${EYE_LEFT.tY0.toFixed(3)}, ${EYE_LEFT.tA.toFixed(3)}, ${EYE_LEFT.tP.toFixed(3)}, ${EYE_LEFT.tSkew.toFixed(3)}, ${EYE_LEFT.bY0.toFixed(3)}, ${EYE_LEFT.bA.toFixed(3)}, ${EYE_LEFT.bP.toFixed(3)}, ${EYE_LEFT.bSkew.toFixed(3)});
    float mR = eyeMask(vUv, ${EYE_RIGHT.x0.toFixed(1)}, ${EYE_RIGHT.x1.toFixed(1)}, ${EYE_RIGHT.xc.toFixed(1)}, ${EYE_RIGHT.hw.toFixed(1)}, ${EYE_RIGHT.tY0.toFixed(3)}, ${EYE_RIGHT.tA.toFixed(3)}, ${EYE_RIGHT.tP.toFixed(3)}, ${EYE_RIGHT.tSkew.toFixed(3)}, ${EYE_RIGHT.bY0.toFixed(3)}, ${EYE_RIGHT.bA.toFixed(3)}, ${EYE_RIGHT.bP.toFixed(3)}, ${EYE_RIGHT.bSkew.toFixed(3)});
    c = drawEye(c, vUv, gazeL, vec2(${(EYE_LEFT.icx / IMG_SIZE).toFixed(5)}, ${(EYE_LEFT.icy / IMG_SIZE).toFixed(5)}), vec2(${EYE_LEFT.rx.toFixed(1)}, ${EYE_LEFT.ry.toFixed(1)}), mL, ${EYE_LEFT.xc.toFixed(1)}, ${EYE_LEFT.hw.toFixed(1)}, ${EYE_LEFT.tY0.toFixed(3)}, ${EYE_LEFT.tA.toFixed(3)}, ${EYE_LEFT.tP.toFixed(3)}, ${EYE_LEFT.tSkew.toFixed(3)}, ${EYE_LEFT.bY0.toFixed(3)}, ${EYE_LEFT.bA.toFixed(3)}, ${EYE_LEFT.bP.toFixed(3)}, ${EYE_LEFT.bSkew.toFixed(3)}, lidColL);
    c = drawEye(c, vUv, gazeR, vec2(${(EYE_RIGHT.icx / IMG_SIZE).toFixed(5)}, ${(EYE_RIGHT.icy / IMG_SIZE).toFixed(5)}), vec2(${EYE_RIGHT.rx.toFixed(1)}, ${EYE_RIGHT.ry.toFixed(1)}), mR, ${EYE_RIGHT.xc.toFixed(1)}, ${EYE_RIGHT.hw.toFixed(1)}, ${EYE_RIGHT.tY0.toFixed(3)}, ${EYE_RIGHT.tA.toFixed(3)}, ${EYE_RIGHT.tP.toFixed(3)}, ${EYE_RIGHT.tSkew.toFixed(3)}, ${EYE_RIGHT.bY0.toFixed(3)}, ${EYE_RIGHT.bA.toFixed(3)}, ${EYE_RIGHT.bP.toFixed(3)}, ${EYE_RIGHT.bSkew.toFixed(3)}, lidColR);

    if (cavityShade > 0.5 && mouthMask > 0.004) {
      c.rgb = mix(c.rgb, cavityCol * c.a, mouthMask);
    }
  }

  gl_FragColor = vec4(c.rgb * vS, c.a);
}`;

type Zone = 'hair' | 'brow' | 'eyeL' | 'eyeR' | 'nose' | 'mouth' | 'cheek' | 'chin';
type Hold = { u: number; v: number; list: Array<[number, number, number, number]>; px: number; py: number };
interface ActExtras {
  jolt?: [number, number, number, number, number];
  lean?: [number, number];
  call?: (now: number) => void;
  gaze?: [number, number, number, number];
  mouth?: number;
  wake?: number;
}
type ActStep = [string, number, number, ActExtras?];

function zoneAt(u: number, v: number): Zone {
  const a = (u - 0.505) / 0.205;
  const b = (v - 0.62) / 0.24;
  if (a * a + b * b > 1 || v < 0.43) return 'hair';
  if (v < 0.525) return 'brow';
  if (v >= 0.53 && v <= 0.61 && u >= 0.35 && u <= 0.475) return 'eyeL';
  if (v >= 0.53 && v <= 0.61 && u >= 0.535 && u <= 0.66) return 'eyeR';
  if (Math.abs(u - 0.506) < 0.055 && v < 0.70) return 'nose';
  if (v >= 0.70 && v <= 0.795 && Math.abs(u - 0.505) < 0.095) return 'mouth';
  return v > 0.795 ? 'chin' : 'cheek';
}

function sampleMedianSkin(data: Uint8ClampedArray, x0: number, y0: number, x1: number, y1: number): [number, number, number] {
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let y = y0; y <= y1; y += 2) {
    for (let x = x0; x <= x1; x += 2) {
      const i = (y * IMG_SIZE + x) * 4;
      if (data[i + 3] > 200) {
        rs.push(data[i] / 255);
        gs.push(data[i + 1] / 255);
        bs.push(data[i + 2] / 255);
      }
    }
  }
  if (rs.length === 0) return [0.91, 0.52, 0.33];
  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const mid = rs.length >> 1;
  return [rs[mid], gs[mid], bs[mid]];
}

function evalLidTop(eye: EyeSpec, t: number): number {
  return eye.tY0 + eye.tA * Math.pow(Math.max(0.0001, Math.abs(t)), eye.tP) + eye.tSkew * t;
}

function evalLidBot(eye: EyeSpec, t: number): number {
  return eye.bY0 - eye.bA * Math.pow(Math.max(0.0001, Math.abs(t)), eye.bP) + eye.bSkew * t;
}

function buildCleanScleraAndSkin(img: HTMLImageElement): {
  canvas: HTMLCanvasElement;
  lidColL: [number, number, number];
  lidColR: [number, number, number];
} {
  const size = IMG_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, size, size);
  const imageData = ctx.getImageData(0, 0, size, size);
  const data = imageData.data;

  // Sample Nived's real warm lit under-eye skin, gently deepened for natural closed-lid tone.
  const rawL = sampleMedianSkin(data, 485, 782, 565, 798);
  const rawR = sampleMedianSkin(data, 725, 782, 805, 798);
  const lidColL: [number, number, number] = [rawL[0] * 0.92, rawL[1] * 0.90, rawL[2] * 0.88];
  const lidColR: [number, number, number] = [rawR[0] * 0.94, rawR[1] * 0.93, rawR[2] * 0.90];

  // Fill the entire eyeball opening inside the exact superellipse contour with seamless 3D-shaded sclera
  // so ZERO black iris crescent, flat gray circle, or leftover catchlight dot ever peeks out behind shifted irises.
  const paintEye = (eye: EyeSpec) => {
    const rs: number[] = [];
    const gs: number[] = [];
    const bs: number[] = [];
    for (let y = 718; y <= 760; y += 1) {
      for (let x = Math.floor(eye.x0) + 6; x <= Math.ceil(eye.x1) - 6; x += 1) {
        if (Math.hypot(x - eye.icx, y - eye.icy) < eye.rx + 8) continue;
        const t = (x - eye.xc) / eye.hw;
        const yt = evalLidTop(eye, t);
        const yb = evalLidBot(eye, t);
        if (y < yt + 8 || y > yb - 5) continue;
        const i = (y * size + x) * 4;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (lum > 175 && data[i + 3] > 200) {
          rs.push(data[i]);
          gs.push(data[i + 1]);
          bs.push(data[i + 2]);
        }
      }
    }
    rs.sort((a, b) => a - b);
    gs.sort((a, b) => a - b);
    bs.sort((a, b) => a - b);
    const pIdx = Math.min(rs.length - 1, Math.floor(rs.length * 0.65));
    const baseR = rs.length ? rs[pIdx] : 226;
    const baseG = gs.length ? gs[pIdx] : 206;
    const baseB = bs.length ? bs[pIdx] : 200;

    for (let y = 698; y <= 774; y += 1) {
      for (let x = Math.floor(eye.x0); x <= Math.ceil(eye.x1); x += 1) {
        const t = (x - eye.xc) / eye.hw;
        const yt = evalLidTop(eye, t);
        const yb = evalLidBot(eye, t);
        if (y < yt - 1.5 || y > yb + 1.5) continue;
        const mx = Math.max(0, Math.min(1, (x - eye.x0) / 2.2)) * Math.max(0, Math.min(1, (eye.x1 - x) / 2.2));
        const my = Math.max(0, Math.min(1, (y - yt + 0.8) / 2.0)) * Math.max(0, Math.min(1, (yb + 0.8 - y) / 2.0));
        const m = mx * my;
        if (m <= 0.001) continue;
        const ny = Math.max(0, Math.min(1, (y - yt) / Math.max(1, yb - yt)));
        const upperSh = 0.64 + 0.36 * Math.pow(Math.min(1, ny / 0.28), 0.75);
        const lowerSh = 0.86 + 0.14 * Math.min(1, (1 - ny) / 0.16);
        const edgeSh = 0.86 + 0.14 * Math.max(0, Math.min(1, 1 - t * t * 0.92));
        const sh = upperSh * lowerSh * edgeSh;
        const sr = Math.min(255, baseR * sh * (1 + (1 - upperSh) * 0.07));
        const sg = Math.min(255, baseG * sh * (1 - (1 - upperSh) * 0.03));
        const sb = Math.min(255, baseB * sh * (1 - (1 - upperSh) * 0.05));
        const i = (y * size + x) * 4;
        data[i] = Math.round(data[i] * (1 - m) + sr * m);
        data[i + 1] = Math.round(data[i + 1] * (1 - m) + sg * m);
        data[i + 2] = Math.round(data[i + 2] * (1 - m) + sb * m);
      }
    }
  };

  paintEye(EYE_LEFT);
  paintEye(EYE_RIGHT);
  ctx.putImageData(imageData, 0, 0);
  return { canvas, lidColL, lidColR };
}

export interface PortraitElements {
  wrap: HTMLElement;
  canvas: HTMLCanvasElement;
  fallback: HTMLImageElement;
  fly: SVGSVGElement;
  hand: SVGSVGElement;
}

export function startPortrait({ wrap, canvas, fallback, fly, hand }: PortraitElements): () => void {
  const maybeGl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!maybeGl) return () => {};
  const gl: WebGLRenderingContext = maybeGl;
  let disposed = false;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Portrait shader compile error:', gl.getShaderInfoLog(shader));
    }
    return shader;
  };
  const pr = gl.createProgram()!;
  const vs = compile(gl.VERTEX_SHADER, VS);
  const fs = compile(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(pr, vs);
  gl.attachShader(pr, fs);
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    console.error('Portrait program link error:', gl.getProgramInfoLog(pr));
    return () => {};
  }
  gl.useProgram(pr);

  const loc = (name: string) => gl.getUniformLocation(pr, name);
  const uLean = loc('lean');
  const uTilt = loc('tilt');
  const uFade = loc('fade');
  const uEyeRig = loc('eyeRig');
  const uGazeL = loc('gazeL');
  const uGazeR = loc('gazeR');
  const uBlinkVal = loc('blinkVal');
  const uMouthOpen = loc('mouthOpen');
  const uLidColL = loc('lidColL');
  const uLidColR = loc('lidColR');
  gl.uniform1f(loc('overS'), OVER);
  gl.uniform1i(loc('faceA'), 0);
  gl.uniform1i(loc('faceB'), 1);
  gl.uniform1i(loc('irisTex'), 2);
  gl.uniform1f(uEyeRig, 0);
  gl.uniform1f(uBlinkVal, 0);
  gl.uniform1f(uMouthOpen, 0);
  gl.uniform3f(uLidColL, 0.92, 0.52, 0.33);
  gl.uniform3f(uLidColR, 0.84, 0.45, 0.30);

  // Soft elastic sheet (damped wave equation)
  const count = M * M;
  const ux = new Float32Array(count);
  const uy = new Float32Array(count);
  const vx = new Float32Array(count);
  const vy = new Float32Array(count);
  const rest = new Float32Array(count * 2);
  const dyn = new Float32Array(count * 3);
  const sx = new Float32Array(count);
  const sy = new Float32Array(count);
  const restX = new Float32Array(count);
  const restY = new Float32Array(count);
  for (let j = 0, k = 0; j < M; j += 1) {
    for (let i = 0; i < M; i += 1) {
      rest[k++] = ORIGIN + i * SPAN;
      rest[k++] = ORIGIN + j * SPAN;
    }
  }
  for (let k = 0; k < count; k += 1) {
    restX[k] = rest[k * 2];
    restY[k] = rest[k * 2 + 1];
  }
  const idx = new Uint16Array(N * N * 6);
  for (let j = 0, k = 0; j < N; j += 1) {
    for (let i = 0; i < N; i += 1) {
      const a = j * M + i;
      const b = a + 1;
      const c = a + M;
      const d = c + 1;
      idx.set([a, c, b, b, c, d], k);
      k += 6;
    }
  }
  const restBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, restBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, rest, gl.STATIC_DRAW);
  const aa = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(aa);
  gl.vertexAttribPointer(aa, 2, gl.FLOAT, false, 0, 0);

  const dynBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW);
  const ad = gl.getAttribLocation(pr, 'd');
  const as = gl.getAttribLocation(pr, 's');
  gl.enableVertexAttribArray(ad);
  gl.vertexAttribPointer(ad, 2, gl.FLOAT, false, 12, 0);
  gl.enableVertexAttribArray(as);
  gl.vertexAttribPointer(as, 1, gl.FLOAT, false, 12, 8);

  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  let brush: Hold | null = null;
  function takeHold(u: number, v: number, radius = 0.19) {
    const list: Array<[number, number, number, number]> = [];
    for (let k = 0; k < count; k += 1) {
      const dx = rest[k * 2] + ux[k] - u;
      const dy = rest[k * 2 + 1] + uy[k] - v;
      const w = Math.exp(-(dx * dx + dy * dy) / (radius * radius));
      if (w > 0.02) list.push([k, w, ux[k], uy[k]]);
    }
    brush = { u, v, list, px: 0, py: 0 };
  }

  function poke(u: number, v: number, dx: number, dy: number, radius = 0.085) {
    for (let k = 0; k < count; k += 1) {
      const ax = rest[k * 2] - u;
      const ay = rest[k * 2 + 1] - v;
      const w = Math.exp(-(ax * ax + ay * ay) / (radius * radius));
      vx[k] += dx * w;
      vy[k] += dy * w;
    }
  }

  function step(dt: number) {
    const c2 = C * C;
    const wo2 = WOBBLE * WOBBLE;
    for (let j = 1; j < N; j += 1) {
      for (let i = 1; i < N; i += 1) {
        const k = j * M + i;
        const l = k - 1;
        const r = k + 1;
        const t = k - M;
        const b = k + M;
        const lx = ux[l] + ux[r] + ux[t] + ux[b] - 4 * ux[k];
        const ly = uy[l] + uy[r] + uy[t] + uy[b] - 4 * uy[k];
        const lvx = vx[l] + vx[r] + vx[t] + vx[b] - 4 * vx[k];
        const lvy = vy[l] + vy[r] + vy[t] + vy[b] - 4 * vy[k];
        vx[k] += (c2 * lx - wo2 * ux[k] - GAMMA * vx[k] + NU * lvx) * dt;
        vy[k] += (c2 * ly - wo2 * uy[k] - GAMMA * vy[k] + NU * lvy) * dt;
      }
    }
    if (brush) {
      for (const [k, w, u0, v0] of brush.list) {
        const K = 3000 * w;
        const D = 90 * w;
        vx[k] += ((u0 + brush.px * w - ux[k]) * K - vx[k] * D) * dt;
        vy[k] += ((v0 + brush.py * w - uy[k]) * K - vy[k] * D) * dt;
      }
    }
    for (let k = 0; k < count; k += 1) {
      ux[k] += vx[k] * dt;
      uy[k] += vy[k] * dt;
    }
  }

  const GAP = SPAN * 0.34;
  const lineA = new Float32Array(M);
  const lineB = new Float32Array(M);
  const lineP = new Float32Array(M);
  function order(start: number, stride: number, field: Float32Array, base: Float32Array) {
    for (let i = 0; i < M; i += 1) {
      const k = start + i * stride;
      lineP[i] = base[k] + field[k];
    }
    lineA[0] = lineP[0];
    for (let i = 1; i < M; i += 1) lineA[i] = Math.max(lineP[i], lineA[i - 1] + GAP);
    lineB[N] = lineP[N];
    for (let i = N - 1; i >= 0; i -= 1) lineB[i] = Math.min(lineP[i], lineB[i + 1] - GAP);
    for (let i = 0; i < M; i += 1) {
      const k = start + i * stride;
      field[k] = (lineA[i] + lineB[i]) / 2 - base[k];
    }
  }
  function untangle() {
    for (let pass = 0; pass < 2; pass += 1) {
      for (let j = 0; j < M; j += 1) order(j * M, 1, sx, restX);
      for (let i = 0; i < M; i += 1) order(i, M, sy, restY);
    }
  }

  const tex: Record<string, WebGLTexture> = {};
  let scleraTex: WebGLTexture | null = null;
  let alphaMap: Uint8ClampedArray | null = null;
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const setTexParams = () => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  const uploadSource = (source: TexImageSource): WebGLTexture => {
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    setTexParams();
    return t;
  };
  const load = (name: string) => new Promise<HTMLImageElement | null>(res => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = `${BASE}${name}.png`;
  });

  const hasFrame = (name: string) => Boolean(tex[name]);
  const hasRealGazeFrames = () =>
    RING.some(dir => hasFrame(EYEFILE[dir]) || hasFrame(GAZE_RING_INDEX[dir]));
  const eyeFileOf = (cell: string): string => {
    if (cell === 'rest') return 'rest';
    const direct = EYEFILE[cell];
    if (direct && tex[direct]) return direct;
    const indexed = GAZE_RING_INDEX[cell];
    if (indexed && tex[indexed]) return indexed;
    return 'rest';
  };

  const ZONES = {
    hover: { eyeL: 'winkl', eyeR: 'winkr', nose: 'cross', mouth: 'kiss' } as Partial<Record<Zone, string>>,
    tap: {
      brow: 'angry',
      eyeL: 'ouch',
      eyeR: 'ouch',
      nose: 'act:sneeze',
      mouth: 'tongue',
      cheek: 'puff',
      chin: 'laugh',
    } as Partial<Record<Zone, string>>,
  };

  const place = (el: SVGSVGElement, u: number, v: number) => {
    el.style.left = `${(u - 0.5) * 100 + 50}%`;
    el.style.top = `${(v - 0.5) * 100 + 50}%`;
  };
  let flyFrom: [number, number] = [1.35, 0.02];
  let flyTo: [number, number] = [1.35, 0.02];
  let flyPos: [number, number] = [1.35, 0.02];
  let handFrom: [number, number] = [1.3, 0.86];
  let handTo: [number, number] = [1.3, 0.86];
  let handGrip: false | 'on' | 'pull' | 'off' = false;
  let handHeld = false;
  let moveT = 0;
  let moveMs = 1;
  const moveFly = (u: number, v: number, ms: number) => (now: number) => {
    flyFrom = flyTo; flyTo = [u, v]; moveT = now; moveMs = Math.max(1, ms);
  };
  const moveHand = (u: number, v: number, ms: number) => (now: number) => {
    handFrom = handTo; handTo = [u, v]; moveT = now; moveMs = Math.max(1, ms);
  };

  function flyAct(): ActStep[] {
    flyTo = [1.35, 0.02];
    fly.style.opacity = '1';
    lookAt = () => flyPos;
    const hop = (u: number, v: number, ms: number): ActStep => ['rest', 40, ms, { call: moveFly(u, v, ms * 0.9) }];
    return [
      hop(0.88, 0.24, 620),
      hop(0.14, 0.36, 680),
      hop(0.88, 0.68, 640),
      hop(0.18, 0.66, 600),
      hop(SPOT.nose[0], SPOT.nose[1], 520),
      ['cross', 90, 950, { jolt: [SPOT.nose[0], SPOT.nose[1], 0, 0.22, 0.055], gaze: [1, 0, -1, 0], mouth: 0.35 }],
      ['whistle1', 90, 340, { call: moveFly(0.5, 0.34, 280), gaze: [0, -1, 0, -1], mouth: 0.25 }],
      ['deadpan', 90, 480, { call: moveFly(SPOT.nose[0], SPOT.nose[1], 320), gaze: [1, 0.2, -1, 0.2] }],
      ['cross', 90, 560, { jolt: [SPOT.nose[0], SPOT.nose[1], 0, 0.22, 0.055], gaze: [1, 0, -1, 0], mouth: 0.45 }],
      ['whistle2', 90, 620, { call: moveFly(1.5, -0.35, 600), gaze: [1, -1, 1, -1], mouth: 0.25 }],
      ['smug', 120, 500],
    ];
  }

  function tugAct(): ActStep[] {
    handTo = [1.3, 0.86];
    hand.style.opacity = '1';
    hand.classList.remove('shut');
    const g = (
      u: number, v: number, ms: number, face: string, grip: false | 'on' | 'pull' | 'off',
      gaze?: [number, number, number, number], mouth?: number,
    ): ActStep => [
      face, 90, ms, { gaze, mouth, call: now => { moveHand(u, v, ms * 0.8)(now); handGrip = grip; } },
    ];
    return [
      g(SPOT.cheekR[0], SPOT.cheekR[1], 760, 'eye:se', false, [0.9, 0.7, 0.9, 0.7], 0),
      g(SPOT.cheekR[0], SPOT.cheekR[1], 240, 'shock', 'on', [1, 0.3, 1, 0.3], 0.55),
      g(0.84, 0.62, 580, 'ouch', 'pull', [1, 0, 1, 0], 0.95),
      g(0.76, 0.66, 240, 'ouch', 'pull', [1, 0.3, 1, 0.3], 0.85),
      g(0.86, 0.60, 240, 'ouch', 'pull', [1, -0.2, 1, -0.2], 0.95),
      g(0.79, 0.64, 260, 'ouch', 'pull', [1, 0.1, 1, 0.1], 0.88),
      g(1.4, 0.25, 950, 'dizzy', 'off', [0, -0.8, 0, -0.8], 0.25),
      ['angry', 120, 500, { mouth: 0 }],
    ];
  }

  const staticActs: Record<string, ActStep[]> = {
    shifty: [
      ['eye:w', 60, 520, { gaze: [-1, 0, -1, 0] }],
      ['eye:e', 60, 600, { gaze: [1, 0, 1, 0] }],
      ['eye:w', 60, 420, { gaze: [-1, 0, -1, 0] }],
      ['eye:rest', 60, 260, { gaze: [0, 0, 0, 0] }],
    ],
    roll: [
      ['eye:w', 60, 160, { gaze: [-1, 0, -1, 0] }],
      ['eye:nw', 50, 90, { gaze: [-0.8, -0.8, -0.8, -0.8] }],
      ['eye:n', 50, 150, { gaze: [0, -1, 0, -1] }],
      ['eye:ne', 50, 90, { gaze: [0.8, -0.8, 0.8, -0.8] }],
      ['eye:e', 50, 190, { gaze: [1, 0, 1, 0] }],
      ['eye:rest', 90, 200, { gaze: [0, 0, 0, 0] }],
      ['deadpan', 120, 500],
    ],
    cross: [
      ['cross', 90, 820, { gaze: [1, 0, -1, 0], jolt: [SPOT.nose[0], SPOT.nose[1], 0, 0.12, 0.08], mouth: 0.4 }],
      ['fish', 120, 700, { gaze: [1, 0.2, -1, 0.2], mouth: 0.65 }],
      ['puff', 120, 560, { jolt: [0.5, 0.72, 0, -0.22, 0.24], mouth: 0 }],
      ['laugh', 90, 500],
    ],
    sneeze: [
      ['sneeze1', 120, 380, { lean: [0, -0.012], gaze: [0, -0.6, 0, -0.6], mouth: 0.55 }],
      ['half', 90, 140],
      ['sneeze1', 90, 480, { lean: [0, -0.016], gaze: [0, -0.8, 0, -0.8], mouth: 0.78 }],
      ['sneeze2', 50, 300, { jolt: [0.5, 0.68, 0, 0.95, 0.3], lean: [0, 0.025], mouth: 0.95 }],
      ['dizzy', 110, 520, { mouth: 0.2 }],
      ['shy', 140, 480, { mouth: 0 }],
    ],
    doze: [
      ['half', 450, 700, { lean: [0.004, 0.008], gaze: [0, 0.7, 0, 0.7] }],
      ['closed', 320, 520, { lean: [0.008, 0.014], gaze: [0, 1, 0, 1] }],
      ['half', 200, 320, { lean: [0.003, 0.005], gaze: [0, 0.5, 0, 0.5] }],
      ['closed', 400, 1100, { lean: [0.01, 0.02], gaze: [0, 1, 0, 1] }],
      ['snore', 260, 2600, { lean: [0.015, 0.026], wake: 1, gaze: [0, 1, 0, 1], mouth: 0.45 }],
      ['shock', 50, 620, { jolt: [0.5, 0.6, 0, -0.65, 0.26], gaze: [0, -0.4, 0, -0.4], mouth: 0.7 }],
    ],
    yawn: [['yawn1', 140, 240], ['yawn2', 140, 200], ['yawn', 170, 900], ['yawn2', 150, 130], ['yawn4', 180, 700]],
    whistle: [['whistle1', 150, 700], ['whistle2', 100, 700], ['whistle1', 100, 620], ['whistle2', 100, 620]],
    gum: [['gum1', 130, 800], ['gum2', 180, 460], ['gum3', 200, 760], ['gumpop', 40, 1300, { jolt: [0.5, 0.72, 0, -0.9, 0.28] }], ['deadpan', 200, 700], ['laugh', 130, 700]],
    flirt: [['smug', 130, 520], ['winkr', 80, 420], ['kiss', 120, 560], ['hearts', 120, 900], ['shy', 160, 620]],
    cheeky: [['winkl', 90, 340], ['tongue', 110, 900], ['grin', 120, 620]],
    sad: [['raised', 140, 500], ['cry', 240, 1500], ['shy', 200, 520]],
    wow: [['stars', 130, 1000], ['grin', 140, 640]],
  };

  const PROCEDURAL_ACTS = ['fly', 'shifty', 'tug', 'roll', 'cross', 'sneeze', 'doze'] as const;
  const FULL_ROTATION = ['yawn', 'shifty', 'gum', 'fly', 'flirt', 'roll', 'sneeze', 'hair', 'tug', 'cross', 'whistle', 'doze', 'cheeky', 'wow', 'sad'] as const;

  const canPlayAct = (name: string): boolean => {
    if ((PROCEDURAL_ACTS as readonly string[]).includes(name)) return true;
    if (name === 'hair') return HAIRS.some(hasFrame);
    const steps = staticActs[name];
    return Boolean(steps && steps.some(([face]) => hasFrame(face)));
  };

  // Runtime state
  let ready = false;
  let visible = true;
  let raf = 0;
  let tStart = 0;
  let last = performance.now();
  let simLeft = 0;
  let pu = 0.5;
  let pv = 0.5;
  let onHead = false;
  let zone: Zone | null = null;
  let zoneSince = 0;
  let lastInput = -1e9;
  let lastPointerMove = -1e9;
  let awake = false;
  let pressed = false;
  let downAt = 0;
  let downU = 0;
  let downV = 0;
  let dragVoiceStage: 0 | 1 | 2 = 0;
  let lastX = 0;
  let lastY = 0;
  let speed = 0;
  let shake = 0;
  let moodFace: string | null = null;
  let moodUntil = 0;
  let contactHover = false;
  let pulls: number[] = [];
  let lookAt: (() => [number, number]) | null = null;
  let act: ActStep[] | null = null;
  let actName: string | null = null;
  let actI = 0;
  let actT = 0;
  let actMouth = 0;
  let rotation: string[] = [];
  let nextIdle = IDLE_MIN_MS;
  let faceA = 'rest';
  let faceB = 'rest';
  let fadeT = 0;
  let fadeMs = 1;
  let logical = 'rest';
  let logicalMs = 70;
  let eyeNow = 'rest';
  let eyeNowMs = 40;
  let wantEyes: string | null = null;
  let actGaze: [number, number, number, number] | null = null;

  // Natural blinking (desktop & mobile)
  let nextBlink = performance.now() + 1800 + Math.random() * 2000;
  let blinkStep = -1;
  let blinkT = 0;
  let blinkVal = 0;
  let doubleBlinkPending = false;

  // Autonomous saccadic wandering (mobile & idle desktop)
  let autoGazeTarget: [number, number] = [0, 0];
  let nextAutoGaze = performance.now() + 800;

  // Expressive mouth opening on stretch/tap (0 = closed resting smile, 1 = wide "O / OUCH!")
  let mouthVal = 0;
  let mouthUntil = 0;
  let speaking = getAvatarSpeaking();
  let lipShape: LipShape = getAvatarLipShape();

  let leanX = 0;
  let leanY = 0;
  let lvX = 0;
  let lvY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let wantLean: [number, number] = [0, 0];
  let hairI = -1;
  let gazeLX = 0;
  let gazeLY = 0;
  let gazeRX = 0;
  let gazeRY = 0;
  let lastScroll = scrollY;
  let scrollUntil = 0;
  let wakeTimer = 0;

  const setFace = (name: string, ms: number) => { logical = name; logicalMs = ms; };
  const setEye = (cell: string, ms: number) => {
    if (hasRealGazeFrames()) {
      const f = eyeFileOf(cell);
      if (tex[f]) { eyeNow = cell; eyeNowMs = ms; }
    } else {
      eyeNow = cell;
    }
  };
  const showTex = (name: string, ms: number, now: number) => {
    if (!tex[name] || name === faceB) return;
    faceA = (now - fadeT) / fadeMs > 0.5 ? faceB : faceA;
    faceB = name;
    fadeT = now;
    fadeMs = Math.min(70, Math.max(1, ms));
  };

  function endAct() {
    act = null; actName = null; actGaze = null; actMouth = 0;
    wantEyes = null; wantLean = [0, 0];
    fly.style.opacity = '0'; hand.style.opacity = '0'; lookAt = null;
    if (handHeld) {
      handHeld = false; handGrip = false; hand.classList.remove('shut'); brush = null;
    }
  }

  function advance(now: number) {
    actI += 1;
    if (!act || actI >= act.length) { endAct(); return; }
    const [pic, fade, , extras] = act[actI];
    actT = now;
    if (pic.startsWith('eye:')) {
      setFace('rest', fade); setEye(pic.slice(4), fade); wantEyes = pic.slice(4);
    } else if (pic === 'half' || pic === 'closed') {
      setFace('rest', fade); setEye(pic, fade); wantEyes = pic;
    } else {
      wantEyes = null; setFace(hasFrame(pic) ? pic : 'rest', fade);
    }
    if (extras) {
      if (extras.jolt) poke(...extras.jolt);
      wantLean = extras.lean ?? [0, 0];
      actGaze = extras.gaze ?? null;
      actMouth = extras.mouth ?? 0;
      if (extras.call) extras.call(now);
    } else {
      wantLean = [0, 0]; actGaze = null; actMouth = 0;
    }
  }

  function startAct(name: string, now: number) {
    endAct();
    actName = name;
    if (name === 'fly') act = flyAct();
    else if (name === 'tug') act = tugAct();
    else if (name === 'hair') act = HAIRS.filter(hasFrame).map(color => [color, 70, 900] as ActStep);
    else act = staticActs[name] ?? null;
    if (!act || act.length === 0) { actName = null; return; }
    actI = -1; actT = now; advance(now);
  }

  function wake(now: number) {
    lastInput = now;
    if (!awake) {
      awake = true;
      nextBlink = now + 1800;
      if (hasFrame('half')) {
        setEye('half', 90);
        clearTimeout(wakeTimer);
        wakeTimer = window.setTimeout(() => { if (awake && !disposed) setEye('rest', 100); }, 110);
      }
    }
    nextIdle = IDLE_MIN_MS + Math.random() * IDLE_SPAN_MS;
  }

  const toUv = (x: number, y: number): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [((x - r.left) / r.width - 0.5) * OVER + 0.5, ((y - r.top) / r.height - 0.5) * OVER + 0.5];
  };
  const solid = (u: number, v: number) =>
    Boolean(alphaMap && u >= 0 && v >= 0 && u < 1 && v < 1 && alphaMap[((v * 128 | 0) * 128 + (u * 128 | 0)) * 4 + 3] > 40);
  const ringFor = (dx: number, dy: number) =>
    RING[Math.round(((Math.atan2(-dy, dx) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 8)) % 16];

  const onMove = (e: PointerEvent) => {
    if (!visible || !ready) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    [pu, pv] = toUv(e.clientX, e.clientY);
    speed += Math.hypot(dx, dy) * 0.004;
    lastPointerMove = now;
    wake(now);
    if (act && !pressed) {
      if (actName === 'doze') { actI = Math.max(actI, act.length - 2); advance(now); }
      else endAct();
    }
    onHead = solid(pu, pv);
    const z = onHead ? zoneAt(pu, pv) : null;
    if (z !== zone) { zone = z; zoneSince = now; }
    wrap.style.cursor = pressed ? 'grabbing' : onHead ? 'grab' : '';
    if (onHead && !pressed) poke(pu, pv, dx * RUB_STRENGTH, dy * RUB_STRENGTH, 0.07);
    if (pressed && brush) {
      let px = pu - brush.u;
      let py = pv - brush.v;
      const L = Math.hypot(px, py);
      if (L > 0) {
        const k = (DRAG_LIMIT * (1 - Math.exp(-L / DRAG_LIMIT))) / L;
        px *= k; py *= k;
      }
      brush.px = px; brush.py = py;
      const pullDist = Math.hypot(px, py);
      if (pullDist > DRAG_LIMIT * 0.72 && dragVoiceStage < 2) {
        dragVoiceStage = 2;
        emitAvatarReaction('hard-pull');
      } else if (pullDist > DRAG_LIMIT * 0.25 && dragVoiceStage < 1) {
        dragVoiceStage = 1;
        emitAvatarReaction('pull');
      }
    }
  };

  const onDown = (e: PointerEvent) => {
    const now = performance.now();
    const [u, v] = toUv(e.clientX, e.clientY);
    if (!solid(u, v)) return;
    lastPointerMove = now;
    wake(now); endAct();
    pressed = true; downAt = now; downU = u; downV = v; dragVoiceStage = 0;
    takeHold(u, v);
    moodFace = null;
    mouthUntil = now + 280;
    wrap.style.cursor = 'grabbing';
    wrap.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const onUp = () => {
    if (!pressed || !brush) return;
    const now = performance.now();
    const L = Math.hypot(brush.px, brush.py);
    const z = zoneAt(downU, downV);
    const held = now - downAt;
    const wasPulled = dragVoiceStage >= 1;
    pressed = false; brush = null; dragVoiceStage = 0;
    wrap.style.cursor = onHead ? 'grab' : '';
    pulls = pulls.filter(t => now - t < 14000);
    if (L < 0.018 && held < 380) {
      if (z === 'hair' && HAIRS.some(hasFrame)) {
        hairI = hairI + 1 >= HAIRS.length ? -1 : hairI + 1;
        while (hairI >= 0 && !hasFrame(HAIRS[hairI])) hairI = hairI + 1 >= HAIRS.length ? -1 : hairI + 1;
      } else {
        const reaction = ZONES.tap[z];
        if (reaction?.startsWith('act:') && canPlayAct(reaction.slice(4))) startAct(reaction.slice(4), now);
        else if (reaction) { moodFace = reaction; moodUntil = now + 1100; }
        mouthUntil = now + (z === 'hair' ? 180 : 320);
        poke(downU, downV, 0, z === 'hair' ? 0.16 : 0.24, 0.06);
        emitAvatarReaction('tap');
      }
      return;
    }
    if (wasPulled && L > DRAG_LIMIT * 0.55) {
      emitAvatarReaction('release');
    }
    pulls.push(now);
    const n = pulls.length;
    mouthUntil = now + 380 + Math.min(480, L * 4000);
    moodFace = n >= 8 ? 'cry' : n >= 5 ? 'angry' : L > DRAG_LIMIT * 0.8 ? 'dizzy' : L > DRAG_LIMIT * 0.45 ? 'scrunch' : 'deadpan';
    moodUntil = now + (n >= 5 ? 2600 : 700 + L * 2800);
  };

  const onLeave = () => { zone = null; };
  const onScroll = () => {
    const now = performance.now();
    if (Math.abs(scrollY - lastScroll) > 2) { scrollUntil = now + 500; lastScroll = scrollY; }
    wake(now);
  };
  const unsubscribeMood = subscribeAvatarMood((mood: ReturnType<typeof getAvatarMood>) => {
    const wasHover = contactHover;
    contactHover = mood === 'warm';
    if (contactHover) { moodFace = 'hearts'; moodUntil = performance.now() + 1e7; }
    else if (wasHover) { moodFace = 'grin'; moodUntil = performance.now() + 700; }
  });
  const unsubscribeSpeaking = subscribeAvatarSpeaking(active => {
    speaking = active;
    if (!active) lipShape = { open: 0, width: 1, round: 0 };
  });
  const unsubscribePulse = subscribeAvatarLipShape(shape => {
    lipShape = shape;
  });

  addEventListener('pointermove', onMove);
  wrap.addEventListener('pointerdown', onDown);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('pointerleave', onLeave);
  addEventListener('scroll', onScroll, { passive: true });

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) { cancelAnimationFrame(raf); raf = 0; }
    else if (ready && !raf && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
  io.observe(wrap);

  const ro = new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const b = canvas.getBoundingClientRect();
    if (b.width <= 0 || b.height <= 0) return;
    canvas.width = Math.round(b.width * dpr);
    canvas.height = Math.round(b.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  });
  ro.observe(canvas);

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    if (!ready || !visible) return;
    const smooth = (rate: number) => 1 - Math.exp(-dt * rate);

    speed *= Math.exp(-dt * 6);
    shake += ((speed > 1.5 ? 1 : 0) - shake) * smooth(speed > 1.5 ? 1.2 : 0.9);

    if (act) {
      if (now - actT > act[actI][2]) advance(now);
    } else if (!pressed && tStart && now - Math.max(lastInput, tStart) > nextIdle) {
      if (rotation.length === 0) rotation = FULL_ROTATION.filter(canPlayAct);
      const next = rotation.shift();
      if (next) startAct(next, now);
      lastInput = now;
      nextIdle = IDLE_MIN_MS + Math.random() * IDLE_SPAN_MS;
      if (!awake) wake(now);
    }

    const mk = Math.min(1, (now - moveT) / moveMs);
    const me = mk * mk * (3 - 2 * mk);
    const buzz = mk >= 1 ? 0.15 : 1;
    flyPos = [
      flyFrom[0] + (flyTo[0] - flyFrom[0]) * me + Math.sin(now * 0.02) * 0.012 * buzz,
      flyFrom[1] + (flyTo[1] - flyFrom[1]) * me + Math.cos(now * 0.027) * 0.012 * buzz,
    ];
    place(fly, flyPos[0], flyPos[1]);

    const hp: [number, number] = [handFrom[0] + (handTo[0] - handFrom[0]) * me, handFrom[1] + (handTo[1] - handFrom[1]) * me];
    place(hand, hp[0], hp[1]);
    if (handGrip === 'on' && !handHeld) {
      takeHold(hp[0], hp[1], 0.22); handHeld = true; hand.classList.add('shut'); handGrip = 'pull';
    }
    if (handHeld && brush) { brush.px = hp[0] - brush.u; brush.py = hp[1] - brush.v; }
    if (handGrip === 'off' && handHeld) { handHeld = false; brush = null; hand.classList.remove('shut'); handGrip = false; }

    // Expression choice & open-mouth stretch intensity
    let want: string | null = 'rest';
    const pull = brush ? Math.hypot(brush.px, brush.py) : 0;
    if (act) want = null;
    else if (pressed) want = pull > DRAG_LIMIT * 0.85 ? 'scared' : pull > DRAG_LIMIT * 0.45 ? 'ouch' : 'shock';
    else if (moodFace && now < moodUntil) want = moodFace;
    else if (shake > 0.55) want = shake > 0.92 ? 'sick' : 'wind';
    else if (zone && now - zoneSince > 80 && ZONES.hover[zone]) want = ZONES.hover[zone]!;
    if (want) setFace(hasFrame(want) ? want : 'rest', want === 'rest' ? 110 : 90);

    // Mouth opens progressively wider while dragging/stretching the face,
    // or lip-syncs to real vowel/consonant shapes while the voice assistant speaks.
    let mouthTarget = 0;
    if (pressed) mouthTarget = Math.min(1, 0.35 + (pull / DRAG_LIMIT) * 0.72);
    else if (now < mouthUntil) mouthTarget = Math.min(0.65, ((mouthUntil - now) / 360) * 0.65);
    else if (speaking) {
      const talkOsc = 0.14 + 0.18 * Math.abs(Math.sin(now * 0.0115));
      mouthTarget = Math.min(0.85, Math.max(lipShape.open, talkOsc * 0.7));
    } else if (act && actMouth > 0) mouthTarget = actMouth;
    mouthVal += (mouthTarget - mouthVal) * smooth(mouthTarget > mouthVal ? 26 : 14);

    // Autonomous saccadic wandering (mobile & idle desktop)
    const isPointerIdle = now - lastPointerMove > AUTO_GAZE_DELAY_MS;
    if (isPointerIdle && now >= nextAutoGaze) {
      if (Math.random() < 0.24) autoGazeTarget = [0, 0];
      else {
        const angle = Math.random() * Math.PI * 2;
        const mag = 0.45 + Math.random() * 0.5;
        autoGazeTarget = [Math.cos(angle) * mag, Math.sin(angle) * mag * 0.72];
      }
      nextAutoGaze = now + 1150 + Math.random() * 1950;
    }

    // Smooth natural blinking (bright lit skin tone — never dims eyes)
    let targetBlink = 0;
    if (!pressed && now >= nextBlink) {
      const elapsed = now - nextBlink;
      if (elapsed < 65) targetBlink = elapsed / 65;
      else if (elapsed < 105) targetBlink = 1;
      else if (elapsed < 205) targetBlink = 1 - (elapsed - 105) / 100;
      else {
        targetBlink = 0;
        if (doubleBlinkPending) { doubleBlinkPending = false; nextBlink = now + 120; }
        else { doubleBlinkPending = Math.random() < 0.2; nextBlink = now + 2400 + Math.random() * 3200; }
      }
    }
    blinkVal += (targetBlink - blinkVal) * smooth(34);

    // Eyes
    const usingRealGaze = hasRealGazeFrames();
    const neutral = logical === 'rest';
    let targetGL: [number, number] = [0, 0];
    let targetGR: [number, number] = [0, 0];

    if (neutral) {
      if (usingRealGaze) {
        if (wantEyes) setEye(wantEyes, 60);
        else if (!awake && hasFrame('closed')) setEye('closed', 200);
        else if (blinkStep >= 0 && hasFrame('closed')) {
          const s = ((now - blinkT) / 62) | 0;
          if (s !== blinkStep) {
            blinkStep = s;
            if (s === 0) setEye(hasFrame('half') ? 'half' : 'closed', 20);
            else if (s === 1) setEye('closed', 20);
            else if (s === 2) setEye(hasFrame('half') ? 'half' : 'closed', 20);
            else blinkStep = -1;
          }
        } else {
          const target = lookAt
            ? [lookAt()[0] - 0.5, lookAt()[1] - 0.57]
            : now < scrollUntil
              ? [0, 1]
              : isPointerIdle
                ? [autoGazeTarget[0] * 0.4, autoGazeTarget[1] * 0.4]
                : [pu - 0.5, pv - 0.57];
          setEye(Math.hypot(target[0], target[1]) < 0.13 ? 'rest' : ringFor(target[0], target[1]), 50);
          if (hasFrame('closed') && now > nextBlink) {
            blinkStep = 0; blinkT = now;
            setEye(hasFrame('half') ? 'half' : 'closed', 20);
            nextBlink = now + 2200 + Math.random() * 3400;
          }
        }
      } else {
        if (actGaze) {
          targetGL = [actGaze[0], actGaze[1]];
          targetGR = [actGaze[2], actGaze[3]];
        } else if (lookAt) {
          const p = lookAt();
          const dxL = p[0] - EYE_LEFT.icx / IMG_SIZE;
          const dyL = p[1] - EYE_LEFT.icy / IMG_SIZE;
          const dxR = p[0] - EYE_RIGHT.icx / IMG_SIZE;
          const dyR = p[1] - EYE_RIGHT.icy / IMG_SIZE;
          const dL = Math.hypot(dxL, dyL) || 1;
          const dR = Math.hypot(dxR, dyR) || 1;
          targetGL = [Math.max(-1, Math.min(1, dxL / Math.max(0.18, dL))), Math.max(-1, Math.min(1, dyL / Math.max(0.18, dL)))];
          targetGR = [Math.max(-1, Math.min(1, dxR / Math.max(0.18, dR))), Math.max(-1, Math.min(1, dyR / Math.max(0.18, dR)))];
        } else if (zone === 'nose' && now - zoneSince > 80 && !isPointerIdle) {
          targetGL = [1, 0.25];
          targetGR = [-1, 0.25];
        } else if (now < scrollUntil) {
          targetGL = [0, 1];
          targetGR = [0, 1];
        } else if (isPointerIdle) {
          targetGL = [autoGazeTarget[0], autoGazeTarget[1]];
          targetGR = [autoGazeTarget[0], autoGazeTarget[1]];
        } else {
          const gx = Math.max(-1, Math.min(1, (pu - 0.5) / 0.52));
          const gy = Math.max(-1, Math.min(1, (pv - 0.57) / 0.45));
          targetGL = [gx, gy];
          targetGR = [gx, gy];
        }
      }
    }

    const eyeLerp = smooth(isPointerIdle ? 11 : 16);
    gazeLX += (targetGL[0] - gazeLX) * eyeLerp;
    gazeLY += (targetGL[1] - gazeLY) * eyeLerp;
    gazeRX += (targetGR[0] - gazeRX) * eyeLerp;
    gazeRY += (targetGR[1] - gazeRY) * eyeLerp;

    const useProceduralEyes = !usingRealGaze && neutral && hairI < 0 && scleraTex !== null;
    if (logical !== 'rest') showTex(logical, logicalMs, now);
    else if (hairI >= 0 && hasFrame(HAIRS[hairI])) showTex(HAIRS[hairI], 70, now);
    else if (usingRealGaze) showTex(eyeFileOf(eyeNow), eyeNowMs, now);
    else showTex('rest', 90, now);

    // Subtle head lean + 3D tilt volume + slight tremor when pulled hard
    const painTremorX = pressed ? Math.sin(now * 0.045) * mouthVal * 0.003 : 0;
    const painTremorY = pressed ? Math.cos(now * 0.058) * mouthVal * 0.0022 : 0;
    const tx = (pressed || handHeld ? (brush ? brush.px * 0.2 : 0) : !isPointerIdle ? Math.max(-0.008, Math.min(0.008, (pu - 0.5) * 0.006)) : autoGazeTarget[0] * 0.004) + wantLean[0] + painTremorX;
    const ty = (pressed || handHeld ? (brush ? brush.py * 0.2 : 0) : !isPointerIdle ? Math.max(-0.006, Math.min(0.006, (pv - 0.55) * 0.004)) : autoGazeTarget[1] * 0.003) + wantLean[1] + painTremorY;
    lvX += ((tx + Math.sin(now * 0.0009) * 0.0012 - leanX) * 70 - lvX * 8) * dt;
    lvY += ((ty + Math.sin(now * 0.0013) * 0.0018 - leanY) * 70 - lvY * 8) * dt;
    leanX += lvX * dt;
    leanY += lvY * dt;

    const tk = smooth(6);
    const lookTiltX = isPointerIdle ? autoGazeTarget[0] * 0.6 : Math.max(-1, Math.min(1, (pu - 0.5) * 1.4));
    const lookTiltY = isPointerIdle ? autoGazeTarget[1] * 0.5 : Math.max(-1, Math.min(1, (pv - 0.55) * 1.4));
    tiltX += (lookTiltX * 0.012 - tiltX) * tk;
    tiltY += (lookTiltY * 0.008 - tiltY) * tk;

    simLeft += dt;
    let steps = 0;
    while (simLeft >= H && steps < 9) { step(H); simLeft -= H; steps += 1; }
    if (steps === 9) simLeft = 0;

    for (let j = 0; j < M; j += 1) {
      for (let i = 0; i < M; i += 1) {
        const k = j * M + i;
        const edge = i === 0 || j === 0 || i === N || j === N;
        sx[k] = edge ? ux[k] : (ux[k] * 4 + ux[k - 1] + ux[k + 1] + ux[k - M] + ux[k + M]) / 8;
        sy[k] = edge ? uy[k] : (uy[k] * 4 + uy[k - 1] + uy[k + 1] + uy[k - M] + uy[k + M]) / 8;
      }
    }
    untangle();
    for (let k = 0, o = 0; k < count; k += 1) {
      dyn[o++] = sx[k];
      dyn[o++] = sy[k];
      const r = k % M;
      const c = (k / M) | 0;
      let shade = 1;
      if (r > 0 && r < N && c > 0 && c < N) {
        shade = Math.max(0.92, Math.min(1.08, 1 - ((sx[k + 1] - sx[k - 1]) + (sy[k + M] - sy[k - M])) * 1.1));
      }
      dyn[o++] = shade;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn);

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, (useProceduralEyes ? scleraTex : tex[faceA]) || tex.rest);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, (useProceduralEyes ? scleraTex : tex[faceB]) || tex.rest);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, tex.rest);
    gl.uniform1f(uFade, useProceduralEyes ? 1 : Math.min(1, (now - fadeT) / fadeMs));
    gl.uniform1f(uEyeRig, useProceduralEyes ? 1 : 0);
    gl.uniform1f(uBlinkVal, useProceduralEyes ? blinkVal : 0);
    gl.uniform1f(uMouthOpen, useProceduralEyes ? mouthVal : 0);
    gl.uniform2f(
      uGazeL,
      (EYE_LEFT.baseOx + gazeLX * (gazeLX < 0 ? EYE_LEFT.shiftLeft : EYE_LEFT.shiftRight)) / IMG_SIZE,
      (gazeLY * (gazeLY < 0 ? EYE_LEFT.shiftUp : EYE_LEFT.shiftDown)) / IMG_SIZE,
    );
    gl.uniform2f(
      uGazeR,
      (EYE_RIGHT.baseOx + gazeRX * (gazeRX < 0 ? EYE_RIGHT.shiftLeft : EYE_RIGHT.shiftRight)) / IMG_SIZE,
      (gazeRY * (gazeRY < 0 ? EYE_RIGHT.shiftUp : EYE_RIGHT.shiftDown)) / IMG_SIZE,
    );
    gl.uniform2f(uLean, leanX, leanY);
    gl.uniform2f(uTilt, tiltX, tiltY);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  }

  (async () => {
    const baseImg = await load('rest');
    if (!baseImg || disposed) return;
    tex.rest = uploadSource(baseImg);
    const built = buildCleanScleraAndSkin(baseImg);
    scleraTex = uploadSource(built.canvas);
    gl.uniform3f(uLidColL, built.lidColL[0], built.lidColL[1], built.lidColL[2]);
    gl.uniform3f(uLidColR, built.lidColR[0], built.lidColR[1], built.lidColR[2]);

    const hitCanvas = document.createElement('canvas');
    hitCanvas.width = hitCanvas.height = 128;
    const hitCtx = hitCanvas.getContext('2d', { willReadFrequently: true })!;
    hitCtx.drawImage(baseImg, 0, 0, 128, 128);
    alphaMap = hitCtx.getImageData(0, 0, 128, 128).data;

    fallback.style.visibility = 'hidden';
    ready = true;
    tStart = performance.now();
    if (visible) raf = requestAnimationFrame(frame);

    const extras = [...availableFiles].filter(name => name !== 'rest');
    let i = 0;
    await Promise.all(
      Array.from({ length: Math.min(6, extras.length) }, async () => {
        while (i < extras.length && !disposed) {
          const name = extras[i++];
          const img = await load(name);
          if (img && !disposed) tex[name] = uploadSource(img);
        }
      }),
    );
  })();

  return () => {
    disposed = true;
    endAct();
    clearTimeout(wakeTimer);
    fallback.style.removeProperty('visibility');
    wrap.style.removeProperty('cursor');
    cancelAnimationFrame(raf);
    unsubscribeMood();
    unsubscribeSpeaking();
    unsubscribePulse();
    io.disconnect();
    ro.disconnect();
    Object.values(tex).forEach(texture => gl.deleteTexture(texture));
    if (scleraTex) gl.deleteTexture(scleraTex);
    gl.deleteBuffer(restBuffer);
    gl.deleteBuffer(dynBuf);
    gl.deleteBuffer(indexBuffer);
    gl.deleteProgram(pr);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    removeEventListener('pointermove', onMove);
    wrap.removeEventListener('pointerdown', onDown);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
    removeEventListener('pointerleave', onLeave);
    removeEventListener('scroll', onScroll);
  };
}
