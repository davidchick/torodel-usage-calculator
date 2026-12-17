# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Torodel Usage Calculator: a mobile-first static web app that calculates usage fees for a shared vacation property. Plain HTML/CSS/JS with no build step, no dependencies and no test suite. It is served by GitHub Pages from the root of `main` (https://davidchick.github.io/torodel-usage-calculator/), so every push to `main` deploys.

## Commands

- Run locally: open `index.html` in a browser (or `python3 -m http.server` in the repo root).
- Syntax check: `node --check app.js`
- Check Pages deploy status: `gh api repos/davidchick/torodel-usage-calculator/pages --jq .status`

## Workflow

The owner wants every change committed and pushed to `main` on GitHub.

## Fee rules (the core business logic)

- $25/night for the first guest, $10/night for each additional guest; a night with 0 guests costs $0. Constants and `nightlyFee()` live at the top of `app.js`.
- Nights run from the arrival date up to but **not including** the departure date (Dec 1 → Dec 3 is 2 nights). This is intentional and confirmed correct by the owner; don't "fix" it.

## Architecture (`app.js`)

A single IIFE with one `state` object: `{ arrival, departure, guests, overrides }`.
- `guests` is the stay-wide default (minimum 1). `overrides` maps `'YYYY-MM-DD'` → guest count (0 allowed) for nights changed individually. A night's guests are its override if it has one, otherwise the default (`guestsFor()`).
- Setting a night back to the default deletes its override. `pruneOverrides()` drops overrides for nights outside the current date range.
- Every mutation goes through `update()` (prune → save to `localStorage` under `torodel-usage-v1` → `render()`). `render()` rebuilds the whole night list from state; there is no incremental DOM patching.
- Dates are parsed and formatted in local time via `parseDate()`/`toKey()`; avoid `new Date('YYYY-MM-DD')`, which parses as UTC and shifts days.
- If the stored state shape changes, bump `STORAGE_KEY` so old saved data isn't misread.

## Styling

The look is 1970s California: sunset header, pool-tile night list, astroturf total bar. The palette is defined as CSS variables in `:root` in `styles.css`; headings use Shrikhand, body text DM Sans (Google Fonts). Keep tap targets at least 42–48px, and keep bottom padding / `env(safe-area-inset-bottom)` in step with the fixed total bar.
