# English Journey

**100% offline, privacy-first English study app for macOS and Windows** — 45 UK/US/IN audio units (`A1 → B1`), an interactive 4-chapter story, an offline Level Test, and **FSRS 6** spaced repetition. No subscriptions, no ads, no accounts, no internet required after download.

---

## Download Now (macOS & Windows)

> **Don't download the source code ZIP unless you are a developer.** Use one of the ready-to-install downloads below:

| Platform | Direct Installer | File |
| :--- | :--- | :--- |
| **Windows (64-bit)** | [**Download for Windows (.exe)**](https://github.com/paulom1007-cmyk/english-journey/releases/latest/download/English.Journey.Setup.1.1.0.exe) | `English Journey Setup 1.1.0.exe` |
| **macOS (Apple Silicon — M1/M2/M3/M4)** | [**Download for Mac Apple Silicon (.dmg)**](https://github.com/paulom1007-cmyk/english-journey/releases/latest/download/English.Journey-1.1.0-arm64.dmg) | `English Journey-1.1.0-arm64.dmg` |
| **macOS (Intel)** | [**Download for Mac Intel (.dmg)**](https://github.com/paulom1007-cmyk/english-journey/releases/latest/download/English.Journey-1.1.0.dmg) | `English Journey-1.1.0.dmg` |

Or browse all versions on the **[Releases Page](https://github.com/paulom1007-cmyk/english-journey/releases/latest)**.

### First-Launch Security Notice (Free Unsigned Open-Source Build)
Because English Journey is free and open-source without paid Apple/Windows code-signing certificates, your OS may show a standard warning on first launch:
- **Windows:** Click **More info → Run anyway** on the SmartScreen prompt.
- **macOS:** Drag **English Journey.app** into **Applications**. If macOS says the app cannot be opened or is damaged, run this once in Terminal:
  ```bash
  xattr -cr "/Applications/English Journey.app"
  ```

### Downloaded the Repository Folder Instead?
Double-click the quick launcher right at the top of the folder:
- **Windows:** `INSTALL-WINDOWS.bat`
- **macOS:** `INSTALL-MAC.command`

---

## Why English Journey?

Most language apps lock core features behind monthly paywalls, require constant internet access, and trap your study history in the cloud. **English Journey** gives you a complete, self-contained English studio right on your desktop:

- **100% Offline & Private** — Every audio track, grammar card, exercise, and voice recording stays on your machine. Zero telemetry, zero external API calls.
- **Native Language Support (5 Languages)** — Automatically opens in **English, Português, Español, Français, or Deutsch** based on your OS language (or switch in 1 click). All interface labels, step-by-step exercise instructions, grammar explanations, and Story Club definitions appear in your native language while all audio and exercises stay in authentic English.
- **Built for Real Progression (A1 → A2 → B1)** — Designed for **20–30 minutes a day** (~2 to 2.5 months of consistent study), taking learners from Beginner foundations to confident Intermediate communication.
- **Science-Backed Retention (FSRS 6)** — Powered by [`ts-fsrs`](https://github.com/open-spaced-repetition/ts-fsrs), the modern Free Spaced Repetition Scheduler that adapts review intervals to your memory.

---

## What's Inside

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
# macOS (.dmg)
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
