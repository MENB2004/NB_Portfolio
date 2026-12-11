# Phase G — Interactive Features & Contact Section

## Gap Analysis (vs Master Prompt Sections 13 & 14)
1. **Interactive Terminal (`src/components/InteractiveTerminal.tsx` — NEW):**
   - Accessible dialog/drawer with prompt `nived@portfolio:~$` supporting commands:
     `help`, `about`, `skills`, `projects`, `github`, `contact`, plus `resume` and `clear`.
   - Outputs concise verified portfolio data and jump/action links; keyboard-friendly (`Esc` to close, `ArrowUp`/`ArrowDown` command history).
2. **`Ctrl + K` Quick Navigation Palette (`src/components/CommandPalette.tsx` — NEW):**
   - Global `Ctrl+K` / `Cmd+K` listener (with subtle trigger button in Navbar/UI so discoverable on touch/mouse too).
   - Filterable actions: jump to any section (`Hero`, `About`, `Skills`, `Projects`, `GitHub`, `Experience`, `Education`, `Security Minded`, `Contact`), open any Project modal, open Interactive Terminal, copy email, open/download résumé, open GitHub/LinkedIn.
3. **Contact & Footer (`src/sections/ContactSection.tsx`, `src/components/ContactForm.tsx`, `src/App.tsx`):**
   - Update Contact heading to **`LET'S BUILD SOMETHING SECURE AND MEANINGFUL.`** (per Section 13).
   - Keep copy email, GitHub/LinkedIn/Instagram links, résumé download (`Nived_B_Resume.pdf`), and validated contact form with loading/success/error states.
   - Add a clean, minimal footer consistent with Section 2 (`Nived B. — Cybersecurity & Software Developer`) and quick links (`GitHub`, `LinkedIn`, `Résumé`, `Terminal`, `Ctrl+K`).

## Files Planned to Create/Modify
- `src/components/InteractiveTerminal.tsx` (new)
- `src/components/CommandPalette.tsx` (new)
- `src/components/Navbar.tsx` (trigger buttons / keyboard hint)
- `src/sections/ContactSection.tsx`
- `src/App.tsx`
- `src/index.css`
