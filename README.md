# English Journey

**A 100% offline, privacy-first English study app for macOS and Windows — combining a structured A1 → B1 curriculum, multi-accent audio, an interactive 4-chapter story, and FSRS 6 spaced repetition.**

No subscriptions. No ads. No cloud accounts. No internet required after installation.

---

## Why English Journey?

Most language apps lock core features behind monthly paywalls, require constant internet access, and trap your study history in the cloud. **English Journey** gives you a complete, self-contained English studio right on your desktop:

- **100% Offline & Private** — Every audio track, grammar card, exercise, and voice recording stays on your machine. Zero telemetry, zero external API calls.
- **Built for Real Progression (A1 → A2 → B1)** — Designed for **20–30 minutes a day** (~2 to 2.5 months of consistent study), taking learners from Beginner foundations to confident Intermediate communication.
- **Science-Backed Retention (FSRS 6)** — Powered by [`ts-fsrs`](https://github.com/open-spaced-repetition/ts-fsrs), the modern Free Spaced Repetition Scheduler that adapts review intervals to your memory.

---

## What's Inside (v1.0)

| Module | What You Get |
| :--- | :--- |
| **Offline Level Test** | 15 progressive diagnostic questions (`A1 → B1`) that automatically place you in the right track and tailor your daily plan. |
| **Learning Path (45 Original Units)** | **15 A1 Beginner**, **8 A2 Pre-Intermediate**, and **22 B1 Intermediate** units — each with original audio, variable speed (`0.75x`–`1.2x`), optional transcript, listening comprehension, fill-in-the-blank practice, grammar focus, and an oral prompt. |
| **3 Real-World Accents** | 45 original audio tracks evenly balanced across **British (UK)**, **American (US)**, and **Indian (IN)** English so your ear adapts to global English. |
| **Story · The Conversation Club** | A 4-chapter interactive audio story with clickable highlighted expressions (save directly to Smart Review with one click), comprehension checks, and speaking reflections. |
| **Smart Review (FSRS 6)** | Automatically captures your mistakes from exercises and story chapters into an **Error Bank**, plus full support for personal flashcards (`Again / Hard / Good / Easy`). |
| **Grammar Guide** | 16 searchable offline reference cards with clear rules, real examples, "Watch out" tips, and direct links to matching practice units. |
| **Writing Lab** | Write short paragraphs offline, run targeted grammar rule checks, and convert detected mistakes into FSRS review cards. |
| **Speaking Lab** | Shadow all 45 audio tracks at your own pace, record temporary voice clips locally, and listen back to self-assess your pronunciation. |
| **Local Backups & Portability** | Automatic daily rotating backups plus one-click JSON export/import so you can carry your progress between Windows and macOS anytime. |

---

## Download & Install (macOS & Windows)

Grab the latest prebuilt installer from the **[Releases](https://github.com/paulom1007-cmyk/english-journey/releases)** page:

- **macOS (Apple Silicon — M1/M2/M3/M4):** `English Journey-<version>-arm64.dmg`
- **macOS (Intel):** `English Journey-<version>.dmg`
- **Windows (x64):** `English Journey Setup <version>.exe`

### First-Launch Security Notice (Unsigned Open-Source Build)

Because English Journey is a free open-source release without paid Apple Developer or Windows EV code-signing certificates, your operating system may display a standard warning on first launch:

- **macOS:** Open the `.dmg` and drag **English Journey.app** into **Applications**. If macOS says the app cannot be opened or is damaged, clear the browser quarantine attribute once in Terminal:
  ```bash
  xattr -cr "/Applications/English Journey.app"
  ```
- **Windows:** On the SmartScreen prompt, click **More info → Run anyway**.

---

## Run or Build from Source

Requires **Node.js 20+**.

```bash
git clone https://github.com/paulom1007-cmyk/english-journey.git
cd english-journey
npm install
npm start
```

Build desktop installers locally (output saved to `dist/`):

```bash
# macOS (.dmg for arm64 & x64)
npm run build:mac

# Windows (.exe NSIS installer)
npm run build:win
```

---

## Security & Privacy Architecture

- **Strict Electron isolation:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- **Zero network egress:** Strict Content Security Policy (`default-src 'self'; media-src 'self' blob:`) and blocked external navigation/popups.
- **Local-only data:** Study progress is stored atomically in your OS user-data directory (`journey-progress.json`) with daily rotating backups. Voice recordings exist only in memory/temporary playback and are never uploaded anywhere.

---

## License

All original code, curriculum units, exercises, and audio tracks in English Journey are released into the public domain under **[The Unlicense](LICENSE)** — completely free for anyone to use, modify, share, or build upon with zero restrictions.

Bundled third-party open-source libraries (such as **Electron** and **ts-fsrs**) remain under their respective original licenses (MIT). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for full attributions.
