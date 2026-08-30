# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Vite dev server
npm run build      # tsc --noEmit + vite build
npm run preview    # serve dist/
npm test           # vitest run (all)
npm run typecheck  # tsc --noEmit

npx vitest run src/lib/recommendation.test.ts   # single file
npx vitest run -t "Kondensationsgefahr"         # single test by name
```

## Architecture

Static single-page app, no backend, no API keys. Vite + TypeScript + Lit web components.

Two strictly separated layers:

- **`src/lib/`** — pure TypeScript, no DOM access. Holds every formula and rule, and is where
  the tests live. `psychrometrics.ts` (Magnus formula, dew point, absolute humidity) →
  `recommendation.ts` (`evaluate()`, the decision rules) → `types.ts`. Alongside:
  `weather.ts` (Open-Meteo client with TTL cache) and `storage.ts` (localStorage persistence).
- **`src/components/`** — Lit elements, no domain logic. `kil-app` holds the state and calls
  `evaluate()`; `kil-station` renders one measuring station and emits `station-change`;
  `kil-verdict` renders the result card; `kil-beam` is the shared g/m³ scale; `kil-metric` is a
  labelled readout.

Keep that split: a formula belongs in `lib/`, never in a component. Components receive derived
values as properties rather than computing them.

Design tokens are CSS custom properties (`--kil-*`) defined on `:root` in `index.html`, including
the dark-mode overrides. `src/styles/tokens.ts` exports the shared Lit `CSSResult` that every
component includes first in its `static styles`. `--kil-accent` is set per verdict by `kil-app`
and cascades into the shadow trees.

## Domain rules that are easy to get wrong

- The decision compares **absolute** humidity (g/m³), never relative. High rF outdoors in winter
  is still drier air than moderate rF indoors.
- Thresholds are deliberately wide (`DELTA_NOISE = 0.5 g/m³`) because consumer hygrometers are
  only accurate to about ±3 % rF. Do not tighten them to `delta > 0`.
- Rule R3 (condensation on the coldest surface) can override an otherwise positive verdict and
  is the reason `surfaceOffsetK` exists. It only fires in summer-condensation weather, so the
  settings card always shows the derived surface temperature, the outdoor dew point and the
  remaining margin — that readout is the slider's feedback for the rest of the year. Don't
  remove it, the control looks broken without it.
- Weather values are model output, not measurements, and the resolved position can be far off
  when geolocation falls back to WiFi/IP. `fetchOutdoor` therefore returns the queried
  coordinates and the service's own `current.time`, and `currentPosition` returns
  `accuracyM`; all three are surfaced in the UI. Never display the fetch time as if it were
  the measurement time.
- Reference values in the docs are computed, not estimated. When a formula or constant changes,
  re-verify the numbers in `docs/01`/`docs/02` and the fixtures in the test files together.

The full model, thresholds and sources are documented in `docs/` — `docs/02-berechnungsmodell.md`
for the formulas, `docs/03-entscheidungslogik.md` for the rules. Keep them in sync with the code.

## Caching (three separate levels, see docs/06)

1. Inputs → `localStorage` key `kil:v1:state`, debounced 400 ms.
2. Weather → `localStorage` key `kil:v2:weather:<lat>:<lon>`, 10 min TTL, stale entries up to
   3 h serve as an offline fallback.
3. App shell → `public/sw.js`, network-first for navigations, cache-first for hashed assets.
   The Open-Meteo request is deliberately excluded so level 2 stays authoritative.

Bump the schema prefix in the storage keys and `CACHE` in `sw.js` together when the persisted
shape changes.

## Constraints

- No browser API exposes temperature or humidity; do not add one (see `docs/04`). Outdoor values
  come from manual entry or Open-Meteo via Geolocation.
- The Govee API needs a secret and sends no CORS headers, so it cannot be called from the
  frontend. Adding it means adding a proxy.
- Fonts are self-hosted via `@fontsource*` so the app stays fully offline-capable — do not swap
  them for a Google Fonts `<link>`.
- UI copy is German.
