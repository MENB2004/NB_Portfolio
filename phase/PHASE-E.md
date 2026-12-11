# Phase E — GitHub Integration (`MENB2004`)

## Gap Analysis (vs Master Prompt Section 8)
Currently there is **no GitHub section** and **no GitHub API service/cache**.

## Implementation Plan
1. **Server-Side Cached Proxy (`server/github.mjs`, `vite.config.ts`, `server/start.mjs`):**
   - Add `/api/github` endpoint fetching `https://api.github.com/users/MENB2004` and `https://api.github.com/users/MENB2004/repos?per_page=100&sort=updated` server-side with in-memory TTL caching (e.g. 15–30 minutes) and `stale-while-revalidate` / graceful error handling for rate limits (`403`/`429`) or network outages.
   - Never expose any GitHub tokens in client-side code. Never expose private repository information.
   - Support clean client fallback if `/api/github` is unavailable in static hosting (attempt direct public unauthenticated GitHub REST fetch with `localStorage`/`sessionStorage` TTL cache, then show a clean unavailable state — never invent stats or contribution counts).
2. **GitHub UI Section (`src/sections/GitHubSection.tsx`, `src/App.tsx`, `src/index.css`):**
   - GitHub Profile Card: avatar, display name (`NIVED B`), `@MENB2004`, verified public repository count, link to `https://github.com/MENB2004`.
   - Public Repository Showcase: curated/recent non-fork public repositories (prioritizing `Naam`, `Password_mutation`, `Vaakyasign`, `Smart-Resume-AI`, `Malayalam_Q-A-`, `PitchPulse_AI`, etc.) showing repository name, language badge, description, stars & forks from actual API response, last updated date, and direct link.
   - Loading, empty, and error/rate-limit states + `View All Repositories` CTA (`https://github.com/MENB2004?tab=repositories`).

## Files Planned to Create/Modify
- `server/github.mjs` (new)
- `vite.config.ts` & `server/start.mjs`
- `src/sections/GitHubSection.tsx` (new)
- `src/App.tsx`
- `src/index.css`
