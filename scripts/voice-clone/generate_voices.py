#!/usr/bin/env python3
"""
Local zero-shot voice cloning batch generator for Meet NB.
Clones YOUR OWN single clean reference recording into every clip in voice_scripts.json
and writes them straight into public/audio/<clip_id>.(mp3|wav).

Uses Chatterbox TTS (open-source, MIT license) locally on your machine — zero cloud uploads,
zero API keys, zero ongoing costs.

Quick start:
  1. Put your clean 30-90s recording at scripts/voice-clone/reference.wav
  2. Preview clips without installing/generating:
       python scripts/voice-clone/generate_voices.py --dry-run
  3. Generate core clips (fast first test):
       uv run --with chatterbox-tts --with torchaudio scripts/voice-clone/generate_voices.py ^
         --ref scripts/voice-clone/reference.wav ^
         --only welcome,home/simple,about/simple,projects/simple,reactions
  4. Generate ALL clips + optional visitor names:
       uv run --with chatterbox-tts --with torchaudio scripts/voice-clone/generate_voices.py ^
         --ref scripts/voice-clone/reference.wav ^
         --names alex,rahul,arjun,ananya
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SCRIPTS = Path(__file__).resolve().parent / "voice_scripts.json"
DEFAULT_OUT = ROOT / "public" / "audio"


def slugify_name(name: str) -> str:
    cleaned = "".join(ch.lower() if ch.isalnum() else "-" for ch in name.strip())
    while "--" in cleaned:
        cleaned = cleaned.replace("--", "-")
    return cleaned.strip("-")


def normalize_waveform(wav):
    """Peak-normalize gently to ~ -1.5 dBFS so every clip plays at consistent loudness."""
    peak = wav.abs().max().item()
    if peak > 1e-4:
        target = 0.84
        wav = wav * (target / peak)
    return wav


def encode_mp3_if_possible(wav_path: Path, mp3_path: Path, ffmpeg: str | None) -> Path:
    if not ffmpeg:
        return wav_path
    cmd = [
        ffmpeg,
        "-y",
        "-loglevel",
        "error",
        "-i",
        str(wav_path),
        "-ac",
        "1",
        "-ar",
        "44100",
        "-b:a",
        "128k",
        str(mp3_path),
    ]
    subprocess.run(cmd, check=True)
    wav_path.unlink(missing_ok=True)
    return mp3_path


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Batch-generate NB portfolio audio from one voice sample.")
    p.add_argument("--ref", type=Path, default=Path(__file__).resolve().parent / "reference.wav", help="Path to your clean 30-90s reference recording.")
    p.add_argument("--scripts", type=Path, default=DEFAULT_SCRIPTS, help="Path to voice_scripts.json.")
    p.add_argument("--out", type=Path, default=DEFAULT_OUT, help="Output folder (default: public/audio).")
    p.add_argument("--only", type=str, default="", help="Comma-separated clip prefixes (e.g. welcome,reactions,projects/naam).")
    p.add_argument("--names", type=str, default="", help="Comma-separated optional visitor names for audio/names/<name>.*.")
    p.add_argument("--format", choices=["auto", "mp3", "wav"], default="auto", help="Output format (auto uses mp3 when ffmpeg is installed, else wav).")
    p.add_argument("--overwrite", action="store_true", help="Re-generate clips even if they already exist.")
    p.add_argument("--dry-run", action="store_true", help="List clips to generate without loading any ML model.")
    p.add_argument("--exaggeration", type=float, default=0.55, help="Expressiveness (0.25=calm, 0.55=warm friendly, 0.8=lively).")
    p.add_argument("--cfg-weight", type=float, default=0.45, help="Reference pacing adherence (0.3-0.6 recommended).")
    p.add_argument("--device", choices=["auto", "cuda", "cpu"], default="auto", help="Compute device.")
    return p.parse_args()


def main() -> int:
    args = parse_args()

    if not args.scripts.is_file():
        print(f"ERROR: Scripts JSON not found: {args.scripts}", file=sys.stderr)
        return 1

    raw_scripts: dict[str, str] = json.loads(args.scripts.read_text(encoding="utf-8"))
    items: list[tuple[str, str]] = list(raw_scripts.items())

    # Filter with --only prefixes if supplied
    if args.only.strip():
        prefixes = [p.strip().lower().strip("/") for p in args.only.split(",") if p.strip()]
        items = [(cid, txt) for cid, txt in items if any(cid.lower().startswith(pref) for pref in prefixes)]

    # Append optional modular visitor name clips
    if args.names.strip():
        for raw_name in args.names.split(","):
            display = raw_name.strip()
            slug = slugify_name(display)
            if slug:
                spoken = display[:1].upper() + display[1:]
                items.append((f"names/{slug}", f"Hey, {spoken}!"))

    ffmpeg = shutil.which("ffmpeg")
    if args.format == "mp3" and not ffmpeg:
        print("WARN: ffmpeg not found on PATH; falling back to .wav output.", file=sys.stderr)
        out_ext = "wav"
    elif args.format == "auto":
        out_ext = "mp3" if ffmpeg else "wav"
    else:
        out_ext = args.format

    todo: list[tuple[str, str, Path]] = []
    for cid, text in items:
        target = args.out / f"{cid}.{out_ext}"
        already_exists = any((args.out / f"{cid}{ext}").exists() for ext in (".mp3", ".m4a", ".ogg", ".wav"))
        if not args.overwrite and already_exists:
            continue
        todo.append((cid, text, target))

    print(f"Total matching clips: {len(items)} | To generate: {len(todo)} | Format: .{out_ext}")
    if args.dry_run:
        for cid, text, target in todo:
            print(f"  - {target.relative_to(ROOT)}  ::  {text[:72]}{'...' if len(text) > 72 else ''}")
        return 0

    if not todo:
        print("Nothing to generate (all target clips already exist). Use --overwrite to re-render.")
        return 0

    if not args.ref.is_file():
        print(f"ERROR: Reference voice recording not found: {args.ref}", file=sys.stderr)
        print("Record 30-90s of clean speech and pass --ref path/to/your_voice.wav", file=sys.stderr)
        return 1

    try:
        import soundfile as sf
        import torch
        from chatterbox.tts import ChatterboxTTS
    except ImportError:
        print("ERROR: Missing packages (torch, soundfile, chatterbox-tts).", file=sys.stderr)
        print("Install in an isolated venv or run via uv:", file=sys.stderr)
        print("  python -m venv scripts/voice-clone/.venv", file=sys.stderr)
        print("  scripts/voice-clone/.venv/Scripts/pip install torch torchaudio chatterbox-tts", file=sys.stderr)
        return 1

    device = args.device
    if device == "auto":
        device = "cuda" if torch.cuda.is_available() else "cpu"

    print(f"Loading Chatterbox TTS on {device} (first run downloads model weights)...", flush=True)
    model = ChatterboxTTS.from_pretrained(device=device)

    for idx, (cid, text, target) in enumerate(todo, start=1):
        target.parent.mkdir(parents=True, exist_ok=True)
        t0 = time.perf_counter()
        exag = args.exaggeration
        if cid.startswith("reactions/"):
            exag = min(0.85, exag + 0.22)
        wav = model.generate(
            text,
            audio_prompt_path=str(args.ref),
            exaggeration=exag,
            cfg_weight=args.cfg_weight,
        )
        wav = normalize_waveform(wav)
        wav_path = target.with_suffix(".wav")
        audio_np = wav.squeeze().detach().cpu().numpy()
        sf.write(str(wav_path), audio_np, model.sr)
        final_path = encode_mp3_if_possible(wav_path, target.with_suffix(".mp3"), ffmpeg if out_ext == "mp3" else None)
        elapsed = time.perf_counter() - t0
        print(f"[{idx}/{len(todo)}] Saved {final_path.relative_to(ROOT)} ({elapsed:.1f}s)", flush=True)

    print("\nDone! Run `npm run build` so Vite picks up all new recordings automatically.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
