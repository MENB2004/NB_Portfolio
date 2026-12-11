# Phase F — Experience, Education, Security Minded & Beyond Code

## Gap Analysis (vs Master Prompt Sections 9, 10, 11, 12)
1. **Experience (`src/data/portfolio.ts`, `src/sections/BackgroundSections.tsx`):**
   - Keep verified entries (`Full-stack development internship`, `Student Development Program in Full Stack Web Development with AI Tools`, `NPTEL: Problem Solving through Programming in C`).
   - Add configurable optional `description`, `organization`, and `date` fields cleanly rendered when present (without inventing employers or dates).
2. **Education (`src/data/portfolio.ts`, `src/sections/BackgroundSections.tsx`):**
   - Keep verified entries (`M.Tech Cybersecurity` at Digital University Kerala `2026–2028 (expected)`, `B.Tech Computer Science` at Sree Buddha College of Engineering `2022–2026`).
   - Add configurable `department`, `relevantCoursework?: string[]`, and `certifications?: string[]` fields (populating only verified items or keeping fields cleanly editable).
3. **Security Minded Section (`src/sections/SecuritySection.tsx` — NEW):**
   - Dedicated dark-themed section titled **`SECURITY MINDED.`** highlighting:
     - Password security & entropy/mutation research (grounded in `Password_mutation` MVS/PSI concepts)
     - Secure application & API design (input validation, rate limiting, safe headers, token hygiene)
     - Authentication, authorization & vulnerability assessment concepts
   - Interactive/clean dark-themed secure development workflow visual (Threat Modeling -> Input & Auth Boundaries -> Entropy/Abuse Testing -> Hardened Delivery).
   - No fabricated pentest certifications or professional security employment claims.
4. **Beyond Code (`src/data/portfolio.ts`, `src/sections/BackgroundSections.tsx`):**
   - Ensure items clearly cover Gaming, Anime, 3D/Creative experimentation, Technology exploration, and Learning new technologies.

## Files Planned to Create/Modify
- `src/data/portfolio.ts`
- `src/sections/SecuritySection.tsx` (new)
- `src/sections/BackgroundSections.tsx`
- `src/App.tsx`
- `src/index.css`
