# Phase D — Project Showcase Implementation

## Gap Analysis (vs Master Prompt Section 7 & 15)
1. **Verified Repository Data (`https://github.com/MENB2004`):**
   - `NAAM` (`https://github.com/MENB2004/Naam`, live demo `https://naam-duk.vercel.app`): Malayalam-first community environmental issue reporting and monitoring platform connecting citizens with Kerala LSGDs and departments (`Suchitwa Mission`, `Haritha Karma Sena`, `KSPCB`, `Irrigation Department`); 4 portals (`/community`, `/authority`, `/officer`, `/admin`); React 18, Vite, TypeScript, Tailwind CSS, Leaflet, i18next, FastAPI, SQLAlchemy 2.0 async, GeoAlchemy2, PostgreSQL 16 + PostGIS 3.4.
   - `VaakyaSign` (`https://github.com/MENB2004/Vaakyasign`): Bidirectional Malayalam Sign Language platform (`msl-app/` React Avatar Viewer + `backend/` video-to-text & sign processing).
   - `Password Mutation Analyzer` (`https://github.com/MENB2004/Password_mutation`): Python & Streamlit research system measuring Shannon entropy, Mutation Vulnerability Score (MVS across 5 predictable mutation vectors), Laplace-smoothed empirical MVS, and Password Security Index (PSI), benchmarked against Dropbox `zxcvbn`.
   - `RealityBIM`: Scan-to-BIM smartphone photogrammetry study (COLMAP, AutoCAD, BIM); no public GitHub repo -> omit repo link cleanly.
   - `AquaGuard`: Community initiative addressing polluted water affecting local families; no IoT claims, no fabricated repo link.
2. **UI & Data Model Upgrades (`src/data/portfolio.ts`, `src/sections/ProjectsSection.tsx`):**
   - Structure each project with explicit `problemStatement`, `solution`, `contribution`, `stack`, `status`, `image`/visual placeholder, `repository`, and `demo`.
   - Enhance project cards and modal dialog to display structured sections (Problem, Solution, My Contribution, Stack, Status, Links) while keeping the existing dark rounded card visual language and accessible `<dialog>` behavior.
   - Enhance `VaakyaSign` and `AquaGuard` visual cards so they serve as crisp, domain-relevant designed project diagrams with proper fallback handling.

## Files Planned to Modify
- `src/data/portfolio.ts`
- `src/sections/ProjectsSection.tsx`
- `src/index.css`
