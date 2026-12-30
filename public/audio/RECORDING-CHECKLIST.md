# NB Human Voice Recording Checklist

Drop your real recorded voice files directly into the matching folders below.  
The app auto-discovers **`.mp3` (recommended)**, **`.m4a`**, **`.ogg`**, or **`.wav`** files at build time via [`src/voice/audioManifest.ts`](../../src/voice/audioManifest.ts).

> **Important:** Zero fake or AI-generated placeholder audio is bundled. If a clip below has not been recorded yet, NB displays the exact synchronized text transcript **without** switching to a robotic browser TTS voice.

---

## Recording & Export Specs (for one consistent human voice across Windows, Android & iOS)

- **Format:** MP3 (mono, `44.1 kHz`, `128–160 kbps`) — smallest & plays identically on Safari iOS, Android Chrome, Windows Edge/Chrome, and Firefox.
- **Loudness:** Normalize to roughly **`-16 LUFS`** (true peak `-1.0 dBTP`).
- **Environment:** Quiet room, soft furnishings behind you, consistent mic distance (`15–20 cm`), slight off-axis angle to reduce plosives.
- **Delivery:** Warm, relaxed, friendly, conversational — like walking a friend through your own screen. Leave `~150–250ms` clean silence before and after each clip.
- **No AI effects or harsh noise gates** — keep natural breathing and human cadence.

---

## 1. Welcome & Modular Greetings (`public/audio/welcome/`)

- [x] `public/audio/welcome/intro.m4a`  
  > "Hey there! I'm NB. Welcome to my portfolio! I'm Nived, and this is where I share my projects, my experiences, the things I've learned and a little about myself. Before we get started, what should I call you?"
- [x] `public/audio/welcome/greeting-morning.m4a`  
  > "Good morning! So glad you stopped by. Scroll around freely and I'll walk you through each part — or tap one of the quick buttons below and I'll take you right there! Oh, and try dragging my face when you're at the top."
- [x] `public/audio/welcome/greeting-afternoon.mp3`  
  > "Good afternoon! So glad you stopped by. Scroll around freely and I'll walk you through each part — or tap one of the quick buttons below and I'll take you right there! Oh, and try dragging my face when you're at the top."
- [x] `public/audio/welcome/greeting-evening.mp3`  
  > "Good evening! So glad you stopped by. Scroll around freely and I'll walk you through each part — or tap one of the quick buttons below and I'll take you right there! Oh, and try dragging my face when you're at the top."
- [x] `public/audio/welcome/greeting-generic.mp3` *(optional fallback if you don't record time-of-day variants)*  
  > "Nice to meet you! So glad you stopped by. Scroll around freely and I'll walk you through each part."
- [x] `public/audio/welcome/greeting-skip.mp3`  
  > "No worries! Glad you're here. Scroll around at your own pace and I'll share the story behind each part — or tap a quick prompt anytime."
- [x] `public/audio/welcome/rename.mp3`  
  > "Of course! What should I call you instead?"

### Optional Modular Visitor Names (`public/audio/names/` — **356 names ready · 8.49 MB**)
When a visitor enters a name matching a file here (lowercase slug, e.g., `alex.mp3`), NB automatically plays `names/alex.mp3` followed seamlessly by `welcome/greeting-<time>.mp3` with a natural `180ms` gap — **never** switching to robotic TTS!
- [x] **9 original recordings** kept untouched (`amritha`, `aromal`, `biju`, `lovecy`, `lovely`, `manilal`, `mohan`, `navaneeth`, `siddharth`)
- [x] **347 locally cloned common names** (38 initial + 309 expanded Kerala, pan-Indian, and international names listed in [`scripts/voice-clone/common_names.txt`](../../scripts/voice-clone/common_names.txt))

---

## 2. Section Introductions (`simple.mp3`, `technical.mp3`, `deep.mp3`, `return.mp3`)

### Hero (`public/audio/home/`)
- [x] `home/simple.mp3`
- [x] `home/technical.mp3`
- [x] `home/deep.mp3`
- [x] `home/return.mp3`

### About Me (`public/audio/about/`)
- [x] `about/simple.mp3`
- [x] `about/technical.mp3`
- [x] `about/deep.mp3`
- [x] `about/return.mp3`

### Skills & Stack (`public/audio/skills/`)
- [x] `skills/simple.mp3`
- [x] `skills/technical.mp3`
- [x] `skills/deep.mp3`
- [x] `skills/return.mp3`
- [x] `skills/select.mp3` *(short reaction when a visitor clicks a skill filter pill, e.g. "Good eye! Here are the builds where I actually used that tool.")*

### Experience & Training (`public/audio/experience/`)
- [x] `experience/simple.mp3`
- [x] `experience/technical.mp3`
- [x] `experience/deep.mp3`
- [x] `experience/return.mp3`

### Education (`public/audio/education/`)
- [x] `education/simple.mp3`
- [x] `education/technical.mp3`
- [x] `education/deep.mp3`
- [x] `education/return.mp3`

### Beyond Code (`public/audio/beyond/`)
- [x] `beyond/simple.mp3`
- [x] `beyond/technical.mp3`
- [x] `beyond/deep.mp3`
- [x] `beyond/return.mp3`

### Projects Overview (`public/audio/projects/`)
- [x] `projects/simple.mp3`
- [x] `projects/technical.mp3`
- [x] `projects/deep.mp3`
- [x] `projects/return.mp3`

### GitHub Activity (`public/audio/github/`)
- [x] `github/simple.mp3`
- [x] `github/technical.mp3`
- [x] `github/deep.mp3`
- [x] `github/return.mp3`

### Security Minded (`public/audio/security/`)
- [x] `security/simple.mp3`
- [x] `security/technical.mp3`
- [x] `security/deep.mp3`
- [x] `security/return.mp3`

### Terminal & Arcade (`public/audio/terminal/`)
- [x] `terminal/simple.mp3`
- [x] `terminal/technical.mp3`
- [x] `terminal/deep.mp3`
- [x] `terminal/return.mp3`

### Contact (`public/audio/contact/`)
- [x] `contact/simple.mp3`
- [x] `contact/technical.mp3`
- [x] `contact/deep.mp3`
- [x] `contact/return.mp3`

---

## 3. Individual Verified Projects (`public/audio/projects/<id>/`)

Record `simple.mp3` first (default when a visitor opens a project card), then `technical.mp3` and `deep.mp3`.  
All scripts live in [`src/voice/narrationConfig.ts`](../../src/voice/narrationConfig.ts).

- **BRNWEB** (`public/audio/projects/brnweb/`)
  - [x] `simple.mp3` · [x] `technical.mp3` · [x] `deep.mp3`
- **VaakyaSign** (`public/audio/projects/vaakyasign/`)
  - [x] `simple.mp3` · [x] `technical.mp3` · [x] `deep.mp3`
- **Password Mutation Analyzer** (`public/audio/projects/password/`)
  - [x] `simple.mp3` · [x] `technical.mp3` · [x] `deep.mp3`
- **SchoolBus Management System** (`public/audio/projects/bus-management/`)
  - [x] `simple.mp3` · [x] `technical.mp3` · [x] `deep.mp3`
- **NAAM** (`public/audio/projects/naam/`)
  - [x] `simple.mp3` · [x] `technical.mp3` · [x] `deep.mp3`
- **Smart Resume AI** (`public/audio/projects/smart-resume/`)
  - [x] `simple.mp3` · [x] `technical.mp3` · [x] `deep.mp3`
- **PitchPulse AI** (`public/audio/projects/pitchpulse/`)
  - [x] `simple.mp3` · [x] `technical.mp3` · [x] `deep.mp3`
- **Department Library** (`public/audio/projects/department-library/`)
  - [x] `simple.mp3` · [x] `technical.mp3` · [x] `deep.mp3`
- **Malayalam Q&A** (`public/audio/projects/malayalam-qa/`)
  - [x] `simple.mp3` · [x] `technical.mp3` · [x] `deep.mp3`

---

## 4. Quick-Ask Replies (`public/audio/quick/`)

- [x] `quick/best-work.mp3` — recommending VaakyaSign, NAAM, and Password Mutation Analyzer
- [x] `quick/play.mp3` — inviting the visitor to try the terminal & 20 arcade cabinets

---

## 5. Playful Portrait Drag & Tap Reactions (`public/audio/reactions/`)

- [x] `reactions/tap.mp3` — *"Hey! Boop!"* / *"Whoa, gentle!"*
- [x] `reactions/pull.mp3` — *"Ow! Hey, watch the cheeks!"*
- [x] `reactions/hard-pull.mp3` — *"Owwww! Stop pulling so hard!"*
- [x] `reactions/release.mp3` — *"Phew! Back in one piece."*

---

## Suggested Minimum Recording Order (Quickest First Impact)
1. `welcome/intro.mp3` + `welcome/greeting-morning.mp3` / `afternoon` / `evening` (or single `greeting-generic.mp3`)
2. `home/simple.mp3`, `about/simple.mp3`, `skills/simple.mp3`, `projects/simple.mp3`, `security/simple.mp3`, `terminal/simple.mp3`, `contact/simple.mp3`
3. Flagship projects: `vaakyasign/simple.mp3`, `naam/simple.mp3`, `password/simple.mp3`, `brnweb/simple.mp3`
4. `reactions/{tap,pull,hard-pull,release}.mp3`
5. Remaining `technical.mp3`, `deep.mp3`, `return.mp3`, and remaining projects.

After dropping files into `public/audio/`, run `npm run build` — Vite auto-detects and wires every recording with zero code edits.
