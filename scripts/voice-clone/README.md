# Local NB Voice Batch Generator

Clone **one clean recording of your own voice** (`30–90s`) into every portfolio narration clip using **Chatterbox TTS** (MIT open-source, runs 100% locally on your PC — no API keys, no cloud uploads).

> Only use a recording of **your own voice**. Raw reference files (`reference.*`) and `.venv` are ignored by `.gitignore`.

## Step 1 — Record One Clean Reference Clip
Record **45–90 seconds** of relaxed, friendly English in a quiet room (`15–20 cm` from mic, minimal echo) and save it as:
```text
scripts/voice-clone/reference.wav
```
Tip: Mention natural words and a couple of your project names (e.g. *Nived*, *VaakyaSign*, *Naam*) in the sample so pacing & accent match cleanly.

## Step 2 — Preview What Will Be Generated (Instant)
```powershell
python scripts/voice-clone/generate_voices.py --dry-run
```

## Step 3 — Generate Clips into `public/audio/`
Create an isolated virtual environment (never global `pip install`):

```powershell
python -m venv scripts/voice-clone/.venv
scripts/voice-clone/.venv/Scripts/pip install torch torchaudio chatterbox-tts
```

Generate the **core high-impact clips first**:
```powershell
scripts/voice-clone/.venv/Scripts/python scripts/voice-clone/generate_voices.py `
  --ref scripts/voice-clone/reference.wav `
  --only welcome,home/simple,about/simple,skills/simple,projects/simple,security/simple,terminal/simple,contact/simple,reactions
```

Generate **everything** (+ optional modular visitor names):
```powershell
scripts/voice-clone/.venv/Scripts/python scripts/voice-clone/generate_voices.py `
  --ref scripts/voice-clone/reference.wav `
  --names alex,rahul,arjun,ananya
```

> **Note:** If `ffmpeg` is installed on your `PATH`, clips export as compact `128 kbps` mono **`.mp3`** automatically. Without `ffmpeg`, they export cleanly as **`.wav`** (which NB also auto-discovers). For smallest mobile downloads, installing `ffmpeg` (`winget install Gyan.FFmpeg`) before running is recommended.

## Step 4 — Rebuild the Portfolio
```powershell
npm run build
```
Vite auto-discovers every generated clip in `public/audio/` with **zero code changes**!

## Useful Flags
- `--only welcome,projects/naam` — generate specific folders/clips only.
- `--overwrite` — re-render clips that already exist.
- `--exaggeration 0.6` — slightly livelier/more expressive tone (`0.25–0.85`).
- `--device cuda` / `--device cpu` — force GPU or CPU.
- Edit any spoken phrasing inside [`voice_scripts.json`](./voice_scripts.json) before running.
