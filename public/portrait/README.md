# Living portrait artwork

The hero portrait (`src/portrait/engine.ts` + `src/components/LivingPortrait.tsx`) renders `/portrait/rest.png` onto a soft, stretchy WebGL mesh (`N = 72`, `OVER = 1.7`, fixed `1/240s` damped-wave physics step, anti-fold `untangle()` pass, volume tilt, gentle cursor rub, and balanced drag elasticity).

## Active features with `rest.png` alone
- Continuous real-iris eye tracking inside pixel-measured almond eyelid curves (single WebGL draw call, zero overlays, moves and stretches with the skin mesh).
- Cross-eyed tracking on nose hover and during the buzzing `#faceFly` idle act.
- Scroll-down look, subtle head lean, elastic grab-and-pull with multi-pull fatigue tracking, and tap zone impulses (`hair`, `brow`, `eyeL`, `eyeR`, `nose`, `mouth`, `cheek`, `chin`).
- Inline SVG props (`#faceFly` nose-landing fly and `#faceHand` open/shut cheek-tugging ghost hand).
- Self-playing procedural idle acts after 30–45 seconds of inactivity (`fly`, `shifty`, `tug`, `roll`, `cross`, `sneeze`, `doze`); any input stops them immediately.
- Static image fallback under `prefers-reduced-motion: reduce` or when WebGL is unavailable.

## Optional full-face expression frames
Drop aligned transparent `1280 × 1280` PNG frames into `public/portrait/` to automatically enable whole-picture swaps (`<= 70ms` crossfade, disabling procedural eye warping when real gaze frames are present):
- Gaze: `gaze-00.png`–`gaze-15.png` (or `right`, `ene`, `upright`, `nne`, `up`, `nnw`, `wnw`, `left`, `wsw`, `downleft`, `ssw`, `down`, `sse`, `downright`, `ese`)
- Blink: `half.png`, `closed.png`
- Expressions & hair: `winkl`, `winkr`, `cross`, `kiss`, `angry`, `ouch`, `tongue`, `puff`, `laugh`, `shock`, `scared`, `scrunch`, `dizzy`, `cry`, `deadpan`, `wind`, `sick`, `hearts`, `grin`, `smug`, `shy`, `fish`, `stars`, `snore`, `sneeze1`, `sneeze2`, `yawn`, `yawn1`, `yawn2`, `yawn4`, `whistle1`, `whistle2`, `gum1`, `gum2`, `gum3`, `gumpop`, `pink`, `blue`, `blonde`

Run `npm run portrait:check` to verify the core 25-frame inventory against `rest.png`.
