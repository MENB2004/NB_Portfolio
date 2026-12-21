# Portfolio Updates Task List

**Repository:** `n:\NB portfolio\nived-portfolio`  
**Status:** `15 / 15` codebase updates completed · `4` external/user-asset items remaining  

---

## Verified Final Build & Test Checks
- `npm run lint` (`oxlint --deny-warnings src server api scripts vite.config.ts`) — `0` warnings, `0` errors (`54` files)
- `npm run build` (`tsc && vite build`) — passed (`dist/index.html` `2.63 kB`, `dist/404.html` `2.63 kB`, CSS `68.65 kB`, `motion-vendor` `142.31 kB`, `index` `256.26 kB`, `ArcadePlayer` `28.52 kB`, `InteractiveTerminal` `7.90 kB`, `CommandPalette` `6.28 kB`)
- `npm run test:arcade` — `11 / 11` tests passing
- `node --test tests/api.test.mjs` — `3 / 3` tests passing
- `npm run portrait:check` — `1 of 25` portrait frames present (`public/portrait/rest.png`)

---

## 1. Backend, Hosting & Deployment `[3/3 Done]`
- [x] **Add serverless Contact API (`/api/contact`)** — Shared validation, `24 KB` cap, `x-forwarded-for` client key, and pre-parsed `request.body` handling in `server/contact.mjs`; Vercel handler in `api/contact.js` (`RESEND_API_KEY`, `WEB3FORMS_ACCESS_KEY`, `CONTACT_WEBHOOK_URL`); `503` UI messaging in `src/components/ContactForm.tsx`; docs in `.env.example` and `README.md`.
- [x] **Harden GitHub API against rate limits (`/api/github`)** — Edge CDN caching (`s-maxage=1200, stale-while-revalidate=86400`) in `server/github.mjs`; 7-day `localStorage` stale snapshot fallback and manual Refresh prompt in `src/sections/GitHubSection.tsx` and `src/index.css`.
- [x] **Configure canonical URL & absolute OG meta tags** — Set `profile.siteUrl` (`https://its-me-nb.vercel.app`) in `src/data/portfolio.ts`, emitting `<link rel="canonical">`, `og:url`, and absolute `social-card.jpg` URLs in `dist/index.html` via `vite.config.ts`.

---

## 2. Frontend UI, UX & Interactions `[9/9 Code Updates Done]`

### 2.1 Navigation, Layout & Mobile UX
- [x] **Unfold hidden `<details>` sections & fix `Experience` nav highlighting** — Rendered `ExperienceSection`, `EducationSection`, `BeyondSection`, and `SecuritySection` directly in Chapters 02 and 04 (`src/App.tsx`).
- [x] **Consolidate above-the-fold sticky chrome** — Placed `ChapterIndicator` below `HeroSection` inside `#main` (`src/App.tsx`), restored full Hero height (`calc(100svh - var(--nav-height) - 1px)`), and compacted `--chapter-height` to `2.25rem` (`src/index.css`).
- [x] **Expose Terminal & section shortcuts in mobile drawer** — Added `GitHub`, `Security`, and `Open Interactive Terminal` actions inside `.nav-mobile-extras` (`src/components/Navbar.tsx`, `src/index.css`).

### 2.2 Portrait, Cursor & Companion Micro-Interactions
- [x] **Restore WebGL soft-mesh Living Portrait with live eye movement & SVG props** — Built `src/portrait/engine.ts` (`N = 72`, `OVER = 1.7`, fixed `1/240s` damped wave, `untangle()`, volume tilt, `DRAG_LIMIT = 0.085`, subtle cursor rub, scroll-down look, nose-hover cross-eyes, `#faceFly` buzzing fly & `#faceHand` ghost-hand cheek-tug SVG props, procedural idle acts after `30–45s`, and single-draw real-iris eye tracking inside pixel-measured almond eyelid curves on `rest.png`). Automatically swaps whole-picture frames (`<= 70ms` crossfade) if optional PNGs are added to `public/portrait/`. Updated `src/components/LivingPortrait.tsx`, `src/index.css`, and `public/portrait/README.md`; removed `PortraitStage.tsx`.
- [x] **Show live companion reactions in Contact (`Chapter 05`)** — Added live form/clipboard companion status messages and `data-mood="success"` styling in `src/sections/ContactSection.tsx` and `src/index.css`.
- [x] **Activate custom cursor pill labels (`data-cursor`)** — Guarded element lookup in `src/components/CustomCursor.tsx` (`instanceof Element`) and added `data-cursor="Play"`, `data-cursor="Study"`, and `data-cursor="Play"` in `src/components/LivingPortrait.tsx`, `src/sections/ProjectsSection.tsx`, and `src/arcade/ArcadeRoom.tsx`.

### 2.3 Section Polish (Projects, Skill Map, Terminal)
- [x] **Add hover state & cue to clickable `.case-card` items** — Added pointer cursor, border highlight, shadow lift, and `.case-open` CTA highlight on hover (`src/index.css`).
- [x] **Improve mobile reading flow & desktop hover in Skill Map** — Extracted shared `InspectorDetails`, added `130ms` desktop hover-intent delay, and rendered the active inspector inline beneath the selected node at `<= 720px` (`src/sections/SkillsSection.tsx`, `src/index.css`).
- [x] **Expand Interactive Terminal commands** — Added `experience`, `education`, `security` (plus quick chip), and `open <project>` modal launch (`src/components/InteractiveTerminal.tsx`, `src/App.tsx`).

---

## 3. Performance, Bundle & Cleanup `[2/2 Done]`
- [x] **Remove unused 3D/motion packages & migrate Skill Map to Framer Motion** — Replaced GSAP `ScrollTrigger` animation in `src/sections/SkillsSection.tsx` with Framer Motion `useInView` + `pathLength`, updated `vite.config.ts`, uninstalled `three`, `@types/three`, `@react-three/fiber`, and `gsap` (`23` packages removed).
- [x] **Lazy-load modals & prune dead CSS / decor assets** — Converted `InteractiveTerminal` and `CommandPalette` to `React.lazy` in `src/App.tsx`, removed legacy CSS rules (`about-pillars`, `project-grid`, `project-featured`, `featured-preview`, `story-notes`, `decor-*`, `hero-tagline`) in `src/index.css`, and deleted unused `cluster.webp` & `moon.webp` in `public/decor/`.

---

## 4. Branding, Tests & Repo Hygiene `[1/1 Code Update Done]`
- [x] **Refresh `social-card.jpg`, add API tests & clean legacy backup** — Generated updated `1200×630` [public/social-card.jpg](file:///n:/NB%20portfolio/nived-portfolio/public/social-card.jpg), added [tests/api.test.mjs](file:///n:/NB%20portfolio/nived-portfolio/tests/api.test.mjs), removed stale `.backup/`, and synced [phase/TASKS.md](file:///n:/NB%20portfolio/nived-portfolio/phase/TASKS.md).

---

## 5. Pending Deployment & Optional User-Supplied Updates `[0/4 Remaining]`
- [ ] **Configure Vercel Environment Variables** — Set `GITHUB_TOKEN` and one contact delivery key (`RESEND_API_KEY`, `WEB3FORMS_ACCESS_KEY`, or `CONTACT_WEBHOOK_URL` per `.env.example`) in Vercel Project Settings before deploying.
- [ ] **Populate verified Experience dates/organizations & optional skill proficiencies** — Fill `date` / `organization` on the 3 `experience` entries (`src/data/portfolio.ts#L449-L467`) and optional `proficiency` labels in `skillGroups` (`src/data/portfolio.ts#L74-L161`, rendered by `src/sections/SkillsSection.tsx#L112`).
- [ ] **Add remaining 24 full-face portrait PNG frames** — Supply aligned transparent `1280×1280` frames (`gaze-00..15`, `half`, `closed`, `smile`, `wink-left`, `wink-right`, `surprise`, `laugh`, `confused` — see `public/portrait/README.md`, checked by `npm run portrait:check`).
- [ ] **Upgrade mobile project previews with real UI screenshots** — Capture mobile screens for **SchoolBus Management System** and **Smart Resume AI** (`src/data/portfolio.ts#L285-L295,L348-L358`) if replacing their `sourcePreview` code excerpts.
