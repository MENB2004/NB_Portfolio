# Phase B — Image Verification, Navigation & Hero Upgrade

## Gap Analysis (vs Master Prompt Sections 2, 3, 4, 15)
1. **Branding & Hero Copy (`src/data/portfolio.ts`, `src/sections/HeroSection.tsx`):**
   - Currently `profile.subtitle` is `'Developer. Builder. Innovator.'` -> update to `'Cybersecurity & Software Developer'`.
   - Add consistent tagline `'Securing ideas. Building software. Solving problems.'` and align `profile.introduction` with Section 2 / Section 4: `"Building secure digital experiences and exploring technology through software development, cybersecurity and intelligent systems."`
   - Update secondary Hero CTA label from `'View my work'` to `'Explore my work'` (keep `Contact me` primary button and `View résumé` link cleanly).
   - Keep `HI, I'M NIVED B.` heading with complete name visible, sufficient spacing above/around the WebGL `LivingPortrait`, subtle floating animation, `Scroll to explore` indicator, `#080808` primary background, and responsive layout.
2. **Navigation (`src/components/Navbar.tsx`, `src/index.css`):**
   - Already uses `About | Skills | Projects | Experience | Contact`, sticky header, active section tracking, hover underline, smooth scroll, and mobile menu toggle.
   - Verify keyboard navigation, skip link visibility/focus behavior, and spacing across breakpoints.
3. **Image & Asset Checks (`src/sections/ProjectsSection.tsx`, `src/sections/AboutSection.tsx`, `src/components/LivingPortrait.tsx`):**
   - All `public/` paths are valid with zero unrelated flower/placeholder photos.
   - Verify loading states, explicit dimensions/aspect ratios, and fallback rendering when any image fails to load.

## Files Planned to Modify
- `src/data/portfolio.ts`
- `src/sections/HeroSection.tsx`
- `src/components/Navbar.tsx` (if needed for focus/accessibility polish)
- `src/index.css` (spacing/alignment polish between heading, portrait, and CTAs)

## Verification Plan
- `npm run lint` and `npm run build`
- Check mobile, tablet, laptop, and desktop CSS rules for Hero & Navbar overflow/overlap.
