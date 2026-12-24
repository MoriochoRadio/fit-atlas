<img src="docs/readme/banner_en.png" width="100%" alt="Fit Atlas — a browser app with a 990-exercise guide, routines and logs. Solo, Aug – Dec 2026, built with AI agents, then verified and cleaned up. 990 exercises (1,008 before intensity-name cleanup), 407 tests pass (60 files, run on 2026-12-24), 16 failed deploys fixed (in a row, per GitHub Actions records). Right: the exercise finder screen">

<div align="center">

[![Deploy](https://github.com/MoriochoRadio/fit-atlas/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/MoriochoRadio/fit-atlas/actions/workflows/deploy-pages.yml) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-3-6E9F18?logo=vitest&logoColor=white)

**Live site → [moriochoradio.github.io/fit-atlas](https://moriochoradio.github.io/fit-atlas/)**

[한국어](README.md) | **English**

</div>

> [!IMPORTANT]
> A solo personal project. An AI agent (Manus) built the first version of the app and together with Claude I verified and cleaned up that output, then rebuilt the screens in December 2026; what I did and what AI did are listed [below](#work-split-with-ai). The app (its UI is in Korean) holds general exercise information and does not replace medical diagnosis or treatment, and records stay only in the browser you use.

## At a glance

<table>
<tr><th width="130" align="left">Intent</th><td>Put finding an exercise, ordering a session, logging it and looking after recovery into one app</td></tr>
<tr><th align="left">Period · Team</th><td>Aug – Dec 2026 (commits on 14 days) · solo · personal project</td></tr>
<tr><th align="left">Stack</th><td>TypeScript · React 19 · Vite 7 · Tailwind CSS 4 · Vitest · GitHub Actions · GitHub Pages</td></tr>
<tr><th align="left">My role</th><td><b>Set the requirements and handed them to an AI agent, pointed out what to fix after looking at the screens, ran each fix before keeping it and checked the test and deploy results</b></td></tr>
<tr><th align="left">Key results</th><td>A site with <b>990 exercises</b> and 6 screens opens on GitHub Pages (checked 2026-12-24)<br>Found the cause of <b>16 consecutive failed deploys</b> (per GitHub Actions records) together with Claude and restored them; 21 of the 23 runs from the fix onward succeeded (as of 2026-12-24)<br>Type check · <b>407 tests</b> (60 files) · build pass (run on 2026-12-24)</td></tr>
</table>

<p align="center">
<a href="#1-why-i-built-it">Why I built it</a> ·
<a href="#2-what-it-does">What it does</a> ·
<a href="#3-how-i-built-it">How I built it</a> ·
<a href="#4-results-and-limits">Results and limits</a> ·
<a href="#5-review">Review</a> ·
<a href="#code-and-running-it">Code and running it</a>
</p>

## 1. Why I built it

My view was that what blocks someone starting to exercise is not willpower but the shape of the information. Which exercise fits my level, which muscles it uses and where pain means stop are scattered, and at the stage of not knowing what to do it is hard to start from logging ("Why I built it" in the [previous README](docs/프로젝트_기록.md), written on 2026-09-02, after the app was built). The requirements document also lists an exercise guide · form and cautions · personalization · logs · recovery guidance as the scope of one app ([requirements check](docs/qa_requirements.md), as of 2026-08-19).

| Problem | Today | This project |
|---|---|---|
| **Scattered&nbsp;information** | Form, muscles used and cautions have to be looked up separately for each exercise | Finds among 990 exercises by name · body part · equipment, and puts form cues · muscles used · common mistakes · a reference link on one card |
| **Getting&nbsp;started** | Without deciding what to do, it is hard to even start logging | Pick a goal · place · time (15 · 30 · 45 min) and it orders warm-up · main movements · cool-down |
| **Accounts&nbsp;and&nbsp;servers** | Records were saved only after login, and the app needed a server · database to run (this app's first structure, commits of 2026-08-13 – 14) | Saves in the browser with no login or server, with JSON backup · import (became a static app on the second day, commit `b3afeaa`) |

## 2. What it does

Enter an exercise name or body part and get matching exercises with form guidance; pick a goal · place · time and get the order for that day. Logged records come back as the last value per exercise and a progress chart. There are six screens: Today · Routine · Find exercises · Body map · My log · Recovery.

<img src="docs/readme/screens_en.png" width="100%" alt="Four phone screens. 1 Find exercises: a search with a variant Korean spelling of push-up that returns 31 results. 2 Routine: a 30-minute full-body session with 5 min warm-up · 18 min main movements · 7 min cool-down and a log button on each exercise. 3 Today: last weights per exercise with a one-tap save button. 4 My log: two numbers per exercise (latest on the left · best on the right; the column headings are scrolled out of view) and a chart of barbell back squat going from 70 to 80 kg. Screens 3 and 4 were captured with 13 sample records loaded">

| User | What they can do |
|---|---|
| **Someone starting to exercise** | Narrow down by body part · purpose · difficulty · equipment, and see easier variations and common mistakes alongside |
| **Someone logging workouts** | See last time's weight and save with one tap, then look back through latest · best values per exercise and a monthly calendar |
| **Someone who sits for long hours** | See 5 · 10 minute recovery routines and nutrition · sleep guidance |

## 3. How I built it

The AI agent Manus built the first version of the app; together with Claude I went over that output against deploy records · screens · counts and fixed the problems found, and in December 2026 the screens and stylesheet were rebuilt around logging. A push to `main` runs type check · tests · build on GitHub Actions and deploys to GitHub Pages, and the app runs only inside the browser with no server.

```mermaid
flowchart LR
    A[Requirements<br/>guide · routines · logs · recovery] --> B[Manus<br/>first version · 160 commits]
    B --> C[Review, cleanup, redesign with Claude<br/>59 commits]
    C --> D[Run, confirm, keep<br/>tests · screens]
    D --> E[Check · test · build<br/>GitHub Actions]
    E --> F[GitHub Pages<br/>static site]
    F --> G[Browser<br/>records in localStorage]
    classDef mine fill:#FFFFFF,stroke:#C8322B,stroke-width:3px,color:#C8322B
    classDef plain fill:#FFFFFF,stroke:#9AA0A8,stroke-width:1px,color:#2B3038
    class A,D mine
    class B,C,E,F,G plain
```

<p align="center"><sub>Thick red border = steps I decided and checked · gray = steps done by AI tools and automation · of 234 commits in total, the other 15 are under an automation account (as of 2026-12-24)</sub></p>

### Work split with AI

| | Work |
|---|---|
| **AI&nbsp;coding&nbsp;tools** | Manus: the entire first version, including screens · exercise catalog · tests · documents (160 commits, 2026-08-13 – 21)<br>Claude: root-cause analysis and code changes in the cleanup stage, the December 2026 redesign of the screens and stylesheet, and added tests (34 → 60 files) (59 commits, all marked as co-authored) |
| **Me** | Set the requirements and handed them to an AI agent, pointed out what to fix after looking at the screens, ran each fix before keeping it and checked the test and deploy results, made the repository public and set up GitHub Pages |

<table>
<tr><th width="90" align="left">Situation</th><td>All 16 of the agent's commit messages said the type check, tests and build were done, but in the GitHub Actions records the deploys for those same commits <b>failed 16 times in a row</b> (2026-08-21). Changes including the agent's design overhaul were not reaching the site.</td></tr>
<tr><th align="left">Action</th><td>Together with Claude I checked the Actions records and found the cause. A change that split 12 small screen pieces (31.7 kB in total) into separately loaded files was breaking 2 tests, so it was reverted, and only the large exercise list bundles and the image export library were left to load late (cause and figures per the record of the fix commit <code>d1a0d73</code>).</td></tr>
<tr><th align="left">Result</th><td>The deploy passed again on 2026-08-25, and <b>21 of the 23 runs from that fix onward succeeded</b> (as of 2026-12-24). Both failed runs passed on the next run.</td></tr>
</table>

## 4. Results and limits

| Item | Result |
|---|---|
| Deployed site | The address opens and the first screen shows · all 6 screens checked on a local build of the same commit (2026-12-24) |
| Exercise catalog | **990 exercises** · 9 categories. 534 based on public exercise data (free-exercise-db) + 456 written by the agent |
| Automated checks | Type check · **407 tests** (60 files) · build pass (2026-12-24, run on Node.js 24) |
| Deploy records | 109 successes · 47 failures out of 156 runs; from the fix run on 2026-08-25 onward, 21 of 23 succeeded (2026-12-24, before this README was pushed). The longest failure streak is 16; the "33" in the fix commit title and the earlier notes is the value written at the time and is not reproduced by the Actions records |
| Before → after cleanup | Exercises 1,008 → **990** (entries that only added an intensity word to the name were sorted out) · 29,448 lines of duplicate data removed · stylesheet source 299 kB → 113 kB · searching a variant spelling of push-up: 0 results (per the commit record) → 31 |

> [!WARNING]
> **Limits** — Records exist only in the browser in use, so moving to another device needs a backup file. The exercise descriptions were written by an AI agent from public guidelines and public data, and the repository has no record of expert review. The 990 reference links on the exercises use only 15 distinct addresses, and 917 of them point to two general guideline pages. There are no motion videos, personalization follows fixed rules only, and results from real users were not measured.

## 5. Review

Even when the commit messages said the tests were done, whether the deploy was working had to be checked separately, and I learned that **a commit message is not evidence**. I also learned that a number is unknown until it is counted: 235 of the 1,008 exercises only added an intensity word to the name, and removing the 18 that overlapped and renaming the rest left 990.

**If I did it again**, I would make a successful deploy the completion condition from the first day of handing work to an agent, and check it by the Actions run result rather than the commit message.

## Code and running it

| Location | Contents |
|---|---|
| [`client/src/pages/Home.tsx`](client/src/pages/Home.tsx) · [`client/src/components/scenes/`](client/src/components/scenes/) | The six screens and their state wiring |
| [`client/src/lib/`](client/src/lib/) | The exercise catalog in 11 files (`catalogPage01 – 11.ts`), search · routine · logging · backup logic and their tests (51 of the 60 test files) |
| [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) | Type check → tests → build → deploy to GitHub Pages |
| [`docs/`](docs/) | The requirements comparison and source documents for the exercise content (in Korean) |

```bash
pnpm install
pnpm dev                                # dev server — open the address shown in the terminal
pnpm check && pnpm test && pnpm build   # type check · tests · build
```

Install · dev server · check · tests · build were confirmed on Node.js 24 and pnpm 10.4.1 (the same versions as the deploy workflow, 2026-12-24). No API key or server is needed.

## More

| Document | Contents |
|---|---|
| [Full&nbsp;project&nbsp;notes](docs/프로젝트_기록.md) | The entire previous README (feature details · data and backup · how it deploys · project structure · retrospective, in Korean) |
| [Requirements&nbsp;check](docs/qa_requirements.md) | A table comparing the first requirements with the implementation (as of 2026-08-19; the exercise count is the value at that time, in Korean) |
| [Content&nbsp;model](docs/content_model.md) · [Source&nbsp;list](docs/research_sources.md) | The data format of exercise · recovery items and the public guidelines consulted (in Korean) |
| [Development&nbsp;archive](https://github.com/MoriochoRadio/fit-atlas/tree/docs/archive) | Progress notes · QA reports from the period it was built with Manus (`docs/archive` branch, in Korean) |

<sub>General exercise information; not a substitute for medical diagnosis or treatment · part of the exercise data comes from free-exercise-db, guidance from public sources such as WHO · CDC · ACSM · MIT License</sub>
