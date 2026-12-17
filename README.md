<div align="center">

# pitchd.

**A daily ear-training game. Hear four notes, play them back.**

[**Play it at pitchd.net →**](https://pitchd.net)

[![CI](https://github.com/krishdeshmukhhh/MusicMemoryGame/actions/workflows/ci.yml/badge.svg)](https://github.com/krishdeshmukhhh/MusicMemoryGame/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Tests](https://img.shields.io/badge/tests-98%20passing-brightgreen)

<img src="docs/screenshots/menu.png" alt="pitchd. menu" width="31%" />&nbsp;
<img src="docs/screenshots/play.png" alt="Playing a round on the piano" width="35%" />&nbsp;
<img src="docs/screenshots/results.png" alt="Results with per-note grades and next steps" width="29%" />

</div>

---

pitchd. is a Wordle-style daily puzzle for your ears. Every day, every player hears the same five 4-note melodies
and recreates them on an on-screen piano. Scoring follows music theory, so an octave or a perfect fifth still
earns partial credit. A second game, **BPM Guesser**, plays a mystery tempo and asks you to match it.

It is a solo project, built end to end: game design, audio engine, backend, SEO and analytics. It's live,
with around **5,000 monthly visitors**.

## Features

- **Two daily games:** a pitch-memory game (50 pts) and BPM Guesser (20 pts), each with streaks, stats and a countdown to the next puzzle.
- **Global leaderboard** with server-verified scores and a "Top 3% today" percentile.
- **Challenge a friend:** any practice game can be shared as a link, so a friend plays the *identical* notes and gets a head-to-head result.
- **Archive:** every past daily is replayable, with your best score per puzzle.
- **Wordle-style sharing:** an emoji grid (🟩 exact · 🟦 octave · 🟨 close · 🟥 miss), the native share sheet on mobile, and a per-result Open Graph image, so links unfurl in iMessage, Discord and X.
- **Six free tools:** a [perfect pitch test](https://pitchd.net/tools/perfect-pitch-test), an [interval ear trainer](https://pitchd.net/tools/interval-trainer), a [tone generator](https://pitchd.net/tools/tone-generator), a [metronome](https://pitchd.net/tools/metronome) and [tap tempo](https://pitchd.net/tools/tap-tempo).
- **30 long-form guides** on ear training and rhythm, generated from one typed data file.
- Keyboard play (`A W S E D F T G …` maps to a piano), screen-reader announcements, reduced-motion support, and no sign-up.

<p align="center">
  <img src="docs/screenshots/bpm.png" alt="BPM Guesser: tap to the beat" width="38%" />&nbsp;&nbsp;
  <img src="docs/screenshots/tone-generator.png" alt="Online tone generator tool" width="46%" />
</p>

## Engineering highlights

**Deterministic daily puzzles, with no answers stored.**
Each day's melodies come from a seeded PRNG (Mulberry32) keyed by the date string (`"2026-12-16-R3"`), so every
player worldwide gets the same puzzle and the server never stores or serves an answer key. The same generator,
keyed by a random 8-character seed instead of a date, powers replayable practice games and challenge links. Tests pin known outputs,
so an accidental change to anyone's puzzle fails CI.

**Scores can't be forged.**
The client submits the 20 notes it played, not a score. The server regenerates that day's answer, recomputes the
score with the same pure scoring function the client uses, and only accepts dates that are "today" somewhere on Earth
(UTC−12 to UTC+14), so the puzzle rolls over at each player's local midnight. Inputs are sanitized, write routes are
rate-limited per IP, and the Postgres tables use row-level security with no public policies, so only the server can
touch them.

**Sample-accurate audio in the browser.**
The metronome, tap tempo and BPM game share one scheduler. A 25 ms JavaScript timer fills a 150 ms lookahead window
with clicks scheduled on the Web Audio hardware clock, so a busy main thread can't make the beat drift, and the tempo
can change mid-click without restarting. The piano synth (Tone.js) downloads during idle time and starts on the first
tap, which satisfies iOS's user-gesture rule. A silent warm-up chord pre-compiles the audio graph, so the first melody
isn't late.

**Initial JavaScript cut by more than half (465 KB → about 213 KB gzipped).**
The three.js background loads after hydration and respects `prefers-reduced-motion`. Article bodies are dynamically
imported. GSAP was replaced with a small Web Animations API helper.

**One React tree, real URLs.**
Every game route renders the same client shell, which switches views with a crossfade and `history.pushState` rather
than page navigations. Every in-app link is still a real `<a href>` (intercepted only on a plain left-click), so
crawlers and cmd-click work, and every view has its own server-rendered page for a direct visit or refresh.

**Built to be found.**
Per-page metadata and canonicals, JSON-LD (VideoGame, WebApplication, FAQPage, Article, BreadcrumbList), a
generated sitemap, and dynamic OG images rendered at the edge (`/api/og`). Free tool pages target high-volume
searches and funnel visitors into the daily game.

**Tested and linted in CI.**
Game rules live in pure modules under `lib/`, separate from React, and are covered by 98 Vitest tests: scoring,
determinism, dates, streaks across DST and leap years, share encoding, server-side validation, rate limiting and
tool logic. GitHub Actions runs lint (0 warnings), type-check, tests and a production build on every push and PR.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["GameClient<br/>(view switching, URL sync)"]
    PH["usePitchGame / useBpmGame<br/>(game state)"]
    LIB["lib/*<br/>pure rules: seed, scoring,<br/>daily, share, archive"]
    AUD["Audio<br/>Tone.js synth · Web Audio scheduler"]
    LS[(localStorage<br/>streaks, stats)]
    UI --> PH --> LIB
    PH --> AUD
    PH --> LS
  end
  subgraph "Vercel (Next.js)"
    API["API routes<br/>scores · sessions · leaderboard · stats"]
    OG["/api/og<br/>edge OG images"]
    VAL["lib/validate<br/>recompute score"]
    API --> VAL --> LIB2["same lib/seed"]
  end
  DB[(Supabase Postgres<br/>RLS, service role only)]
  PH -- "notes played" --> API
  API --> DB
```

| Layer | Tech |
|---|---|
| App | Next.js 16 (App Router, React Server Components), React 19, TypeScript |
| Styling | Tailwind CSS v4 with design tokens |
| Audio | Web Audio API, Tone.js (lazy-loaded) |
| Visuals | three.js particle field (lazy-loaded), Web Animations API |
| Data | Supabase (Postgres), Vercel Analytics |
| Quality | Vitest, ESLint, `tsc --noEmit`, GitHub Actions |
| Hosting | Vercel |

## Running locally

```bash
git clone https://github.com/krishdeshmukhhh/MusicMemoryGame.git
cd MusicMemoryGame
npm install
npm run dev          # http://localhost:3000
```

Supabase is optional. Without it, the games, tools and articles all work, and the leaderboard and global counters
degrade gracefully. To enable them, copy `.env.example` to `.env.local`, fill in your project's keys, and run
`supabase/schema.sql` in the Supabase SQL editor.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run check` | Lint, type-check and tests (what CI runs, plus a build) |
| `npm test` | Vitest unit tests |
| `npm run build` | Production build |

## Project structure

```
app/            routes: game pages, /archive, /tools/*, /articles/*, API routes, OG images, sitemap
components/     GameClient (orchestrator), views/, tools, shared UI
hooks/          usePitchGame, useBpmGame (all game state and audio side effects)
lib/            pure, tested logic: seed, daily, bpm, share, challenge, archive, validate, rate-limit, metronome
tests/          Vitest suites for everything in lib/
supabase/       schema.sql (tables, indexes, row-level security)
```

[`CLAUDE.md`](CLAUDE.md) documents the architecture in depth, and [`IMPROVEMENTS.md`](IMPROVEMENTS.md) is the
changelog and ranked roadmap.

## Author

Built by **Krish Deshmukh**: [GitHub](https://github.com/krishdeshmukhhh) · [LinkedIn](https://linkedin.com/in/krish-deshmukh) · [Instagram (@krishdevlog)](https://instagram.com/krishdevlog)
