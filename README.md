# 5BX Tracker

A local-first Progressive Web App for tracking the 5BX exercise plan. It runs entirely in the browser: data is stored in IndexedDB and can be exported and imported as JSON.

**Live app:** https://piwi-code.github.io/5bx/

## Features

- Guided session: fixed reps with a time limit per exercise, one tap when done, and overtime counted. Adjustable gaps, chimes and pause. A reload resumes it, paused.
- Quick log for entering or back-dating a session, with editing and deletion from Progress
- 3 charts of 8 levels, with an optional level-up offer (all four exercises in time twice running, 7 days in a row, or 14 sessions)
- Optional cardio: run on the spot, row or run outside with a target per level, or skip rope for time
- Works offline once loaded

## Structure

- `src/domain/`: pure TypeScript models and rules, with no UI or storage imports
- `src/data/`: repository interface, IndexedDB (Dexie) adapter and backup validation
- `src/ui/`: React and Tailwind views
- `docs/`: [design specification](docs/DESIGN.md) and [decisions on what it leaves open](docs/DECISIONS.md)

To add a chart, append it to `src/domain/catalog/program.json`.

## Development

```bash
npm install
npm run dev
npm run test
npm run build
```

## Deployment

Every push to `main` runs the tests and, if they and the build pass, deploys to GitHub Pages. Pull requests are tested and built but not deployed.

One-time setup: **Settings → Pages → Source → GitHub Actions**.
