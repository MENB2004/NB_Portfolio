import { useEffect, useRef } from 'react';
import {
  getAvatarLipShape,
  getAvatarSpeaking,
  subscribeAvatarLipShape,
  subscribeAvatarSpeaking,
  type LipShape,
} from '../portrait/avatarEvents';

// Crop focused tightly around Nived's head/face on the 1280x1280 rest.png
const CROP_X = 270;
const CROP_Y = 420;
const CROP_SIZE = 740;

const MOUTH_CX = 642;
const MOUTH_CY = 944.5;
const MOUTH_HW = 92;

interface Props {
  size?: number;
  speaking?: boolean;
}

/**
 * Lightweight circular talking headshot docked beside/inside the Voice Assistant dock
 * whenever the visitor scrolls past the hero. Renders Nived's real /portrait/rest.png
 * with smooth blinking eyes and real vowel-shaped lip-sync matching the voice guide.
 */
export default function MiniTalkingAvatar({ size = 64, speaking: speakingProp }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const scale = (size * dpr) / CROP_SIZE;

    let disposed = false;
    let raf = 0;
    let img: HTMLImageElement | null = null;
    let speaking = speakingProp ?? getAvatarSpeaking();
    let targetShape: LipShape = getAvatarLipShape();
    let curOpen = 0;
    let curWidth = 1;
    let curRound = 0;
    let nextBlink = performance.now() + 1800 + Math.random() * 2000;
    let last = performance.now();

    const unsubSpeak = subscribeAvatarSpeaking(v => {
      speaking = v;
    });
    const unsubShape = subscribeAvatarLipShape(s => {
      targetShape = s;
    });

    const image = new Image();
    image.src = '/portrait/rest.png';
    image.onload = () => {
      if (!disposed) {
        img = image;
      }
    };

    const toLocalX = (px: number) => (px - CROP_X) * scale;
    const toLocalY = (py: number) => (py - CROP_Y) * scale;

    const drawFrame = (now: number) => {
      raf = requestAnimationFrame(drawFrame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!img) return;

      const lerp = 1 - Math.exp(-dt * 20);
      const fallbackOsc =
        speaking && targetShape.open < 0.08
          ? 0.14 + 0.18 * Math.abs(Math.sin(now * 0.012))
          : 0;
      const desiredOpen = Math.max(targetShape.open, fallbackOsc);
      curOpen += (desiredOpen - curOpen) * lerp;
      curWidth += (targetShape.width - curWidth) * lerp;
      curRound += (targetShape.round - curRound) * lerp;

      // Natural blinking
      let blink = 0;
      if (now >= nextBlink) {
        const el = now - nextBlink;
        if (el < 65) blink = el / 65;
        else if (el < 105) blink = 1;
        else if (el < 195) blink = 1 - (el - 105) / 90;
        else nextBlink = now + 2400 + Math.random() * 3200;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle speaking bob
      const bobY = speaking ? Math.sin(now * 0.0085) * 2.2 * dpr : Math.sin(now * 0.0025) * 0.9 * dpr;

      ctx.save();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
      ctx.clip();

      // Soft dark backdrop
      const grad = ctx.createRadialGradient(w / 2, h * 0.35, 2, w / 2, h / 2, w * 0.65);
      grad.addColorStop(0, '#2a1f3f');
      grad.addColorStop(1, '#0e0a16');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.drawImage(img, CROP_X, CROP_Y, CROP_SIZE, CROP_SIZE, 0, bobY, w, h);

      // Crisp warm skin-matched eyelid blink
      if (blink > 0.04) {
        const drawLid = (cx: number, cy: number, rx: number, ry: number, color: string) => {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(toLocalX(cx), toLocalY(cy) + bobY, rx * scale, ry * scale, 0, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = color;
          const lidH = ry * 2 * scale * blink;
          ctx.fillRect(toLocalX(cx - rx), toLocalY(cy - ry) + bobY, rx * 2 * scale, lidH);
          // Thin upper lash line
          ctx.fillStyle = '#1b0f0c';
          ctx.fillRect(
            toLocalX(cx - rx),
            toLocalY(cy - ry) + bobY + Math.max(0, lidH - 4 * scale),
            rx * 2 * scale,
            4.5 * scale,
          );
          ctx.restore();
        };
        drawLid(530, 735, 62, 34, '#e68454');
        drawLid(764, 735, 61, 34, '#d7744d');
      }

      // Expressive phoneme-shaped lip movement right on the mouth seam
      if (curOpen > 0.04) {
        const mx = toLocalX(MOUTH_CX);
        const my = toLocalY(MOUTH_CY) + bobY;
        const halfW = MOUTH_HW * (0.42 + 0.36 * curWidth - 0.16 * curRound) * scale;
        const halfH = (3 + curOpen * 27) * scale;

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(mx, my + halfH * 0.15, halfW, halfH, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#2d0a0c';
        ctx.fill();
        ctx.clip();

        // Warm inner depth
        ctx.beginPath();
        ctx.ellipse(mx, my + halfH * 0.35, halfW * 0.78, halfH * 0.85, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#4c1416';
        ctx.fill();

        // Soft ivory upper teeth band when opening wide
        if (curOpen > 0.22) {
          ctx.fillStyle = '#ede2d8';
          ctx.fillRect(mx - halfW * 0.62, my - halfH * 0.82, halfW * 1.24, halfH * 0.42);
        }

        // Rounded coral tongue near bottom
        if (curOpen > 0.28) {
          ctx.beginPath();
          ctx.ellipse(mx, my + halfH * 0.72, halfW * 0.56, halfH * 0.46, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#c44348';
          ctx.fill();
        }
        ctx.restore();

        // Soft lower lip highlight below opening
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(mx, my + halfH + 3.5 * scale, halfW * 0.82, 5.5 * scale, 0, 0, Math.PI);
        ctx.fillStyle = 'rgba(232, 114, 108, 0.55)';
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(drawFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      unsubSpeak();
      unsubShape();
    };
  }, [size, speakingProp]);

  return (
    <canvas
      ref={ref}
      className="mini-talking-canvas"
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
