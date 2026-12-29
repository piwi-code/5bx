# 5BX Tracker

A local-first Progressive Web App for tracking the 5BX exercise plan. It runs entirely in the browser: data is stored in IndexedDB and can be exported and imported as JSON.

**Live app:** https://piwi-code.github.io/5bx/

> **Status: skeleton.** Navigation, storage and backup are in place. The exercises, progression rules and session tracking are still to be built from the design document.

## Structure

- `src/domain/`: pure TypeScript models and rules, with no UI or storage imports
- `src/data/`: repository interface, IndexedDB (Dexie) adapter and backup validation
- `src/ui/`: React and Tailwind views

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
