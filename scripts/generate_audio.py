#!/usr/bin/env python3
"""Generate 30 original MP3 audio tracks in handoff/content/audio/ using local VoiceStudio CLI + ffmpeg."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PACK_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else (ROOT / "content" / "practice_pack.json")
SCRIPTS_DIR = ROOT / "content" / "scripts"
AUDIO_DIR = ROOT / "content" / "audio"
VS_CLI = Path("/Applications/VoiceStudio.app/Contents/Resources/cli/voicestudio")

def main():
    if not VS_CLI.exists():
        print(f"Error: VoiceStudio CLI not found at {VS_CLI}", file=sys.stderr)
        sys.exit(1)

    SCRIPTS_DIR.mkdir(parents=True, exist_ok=True)
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    units = json.loads(PACK_PATH.read_text(encoding="utf-8"))
    total = len(units)
    for idx, u in enumerate(units, 1):
        uid = u["id"]
        txt_path = SCRIPTS_DIR / f"{uid}.txt"
        wav_path = AUDIO_DIR / f"{uid}.wav"
        mp3_path = AUDIO_DIR / f"{uid}.mp3"

        txt_path.write_text(u["script"], encoding="utf-8")

        if mp3_path.exists() and mp3_path.stat().st_size > 2000:
            print(f"[{idx}/{total}] {uid} already exists, skipping.")
            continue

        print(f"[{idx}/{total}] Generating {uid} ({u['accent']} · {u['voiceId']})...", flush=True)
        subprocess.run(
            [
                str(VS_CLI),
                "speak",
                "--voice", u["voiceId"],
                "--engine", "omnivoice",
                "--seed", "81",
                "--speed", "0.94",
                "--text-file", str(txt_path),
                "-o", str(wav_path),
            ],
            check=True,
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(wav_path),
                "-codec:a", "libmp3lame",
                "-qscale:a", "5",
                str(mp3_path),
            ],
            check=True,
        )
        wav_path.unlink(missing_ok=True)

    print(f"Done! All {total} MP3 files ready in {AUDIO_DIR}")

if __name__ == "__main__":
    main()
