# Phase C — About & Skills Upgrade

## Gap Analysis (vs Master Prompt Sections 5 & 6)
1. **About Section (`src/data/portfolio.ts`, `src/sections/AboutSection.tsx`):**
   - Align `profile.about` strictly with Section 5 copy (personal introduction, technical interests in software dev/cybersecurity/AI/emerging tech, development philosophy across lifecycle, current focus on learning by building).
   - Add clear scannable focus highlights (Personal Introduction / Technical Interests / Development Philosophy / Current Focus) paired cleanly with the floating 3D objects (`moon`, `sculpture`, `brick`, `cluster`) and `ContactButton` CTA without inventing employment or years of experience.
2. **Skills Section (`src/data/portfolio.ts`, `src/sections/SkillsSection.tsx`, `src/sections/MarqueeSection.tsx`, `src/index.css`):**
   - Reorganize from 7 categories into the exact 6 required categories:
     1. `Programming`: Python, Java, C, JavaScript, TypeScript
     2. `Software Development`: React, Next.js, HTML, CSS, Tailwind CSS, FastAPI, Node.js, REST APIs
     3. `Cybersecurity`: Password Security, Entropy Analysis, Mutation Vulnerability Assessment, Security Concepts, Vulnerability Assessment
     4. `Database & Tools`: PostgreSQL, PostGIS, SQLAlchemy, Docker, Git, GitHub
     5. `AI & Machine Learning`: Computer Vision, CNN / LSTM, Deep Learning, Machine Learning, Photogrammetry
     6. `Engineering Technology`: AutoCAD, BIM, COLMAP, Reality Capture
   - Upgrade `SkillsSection.tsx` from plain closed `<details>` lists into interactive category cards/accordions with category icons, subtle hover animations, and optional configurable `proficiency` badge slot (omitting unverified ratings).
   - Preserve the signature light-contrast `#efeeeb` section design.

## Files Planned to Modify
- `src/data/portfolio.ts`
- `src/sections/AboutSection.tsx`
- `src/sections/SkillsSection.tsx`
- `src/sections/MarqueeSection.tsx` (if needed for category labels)
- `src/index.css`
