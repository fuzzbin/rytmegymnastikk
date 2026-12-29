# v1 step 1: port Rhythm Dojo to Vite + TypeScript + Vitest

Goal: same behaviour and look as `legacy/rhythm-dojo.html`, split into testable modules.

## Approach
- **Recommended:** split directly into the planned folders, with a pure core and small vanilla UI modules.
- Alternative: type the whole script as one file first, then split. Easier to compare, but the work is done twice.
- Alternative: add a central store and event system. Cleaner wiring, but that is a redesign.

## Files
- `src/model/`: `types.ts`, `meters.ts` (meters, level names), `parse.ts`, `patterns.ts`
- `src/model/`: `exercise.ts` (build, onset signature), `generator.ts` (generate, mutate), `counting.ts`
- `src/notation/`: `glyphs.ts` (heads, rests, flags), `layout.ts` (rows, x positions, tickToX), `render.ts` (SVG strings)
- `src/audio/`: `context.ts`, `sounds.ts`, `run.ts` (tap, listen, pick and calibration runs), `taps.ts` (timestamps)
- `src/scoring/`: `match.ts` (matching, grades, score), `tips.ts`, `calibration.ts` (median offset)
- `src/storage/`: `store.ts` (settings, history, pick stats, same key `rhythm-dojo:v1`)
- `src/ui/`: `sheet.ts`, `settings.ts`, `pad.ts`, `results.ts`, `pick.ts`, `progress.ts`, `keyboard.ts`
- Root: `index.html` (same markup), `src/style.css` (same CSS), `src/main.ts` (wiring)

## Main types
- `Tick` = number (12 per quarter); `MeterId` = '4/4' | '3/4' | '2/4' | '2/2' | '6/8'
- `Meter`: bar, beat and sub lengths, plus how the time signature is drawn
- `Item`: d, base, dot, rest, tie, tup
- `Pattern`: src, span, level, items, restOnly
- `RhythmEvent`: Item + pos, tick, bar, group, tiedFrom, onset, idx
- `Exercise`: meter, events, barEvents, totalTicks. A MusicXML import would produce this too.
- `GeneratedExercise`: Exercise + placements (only the generator and quiz distractors need them)
- `Layout`, `ScoreResult`, `Settings`, `LevelStats`, `PickStats`

## UI wiring
- `main.ts` loads the store, holds app state (mode, exercise, layout, feedback) and creates the UI modules.
- UI modules get what they need as arguments and report back through callbacks; no globals.
- `run.ts` schedules audio and reports frames and the finished run; it never touches the page.
- A finished tap run goes: score, save, redraw sheet with feedback, show result and tip.

## Deliberate internal differences (nothing visible)
- Layout returns note x positions instead of writing them onto events.
- Settings and randomness are passed in, so tests are repeatable.
- The claude.ai-only `claude:search` meta tag is dropped.
- Google Fonts stays for now; self-hosting comes with the PWA step.
- Quirks in the prototype are ported as they are and listed for you afterwards.

## Commits (local only, no push)
1. Add `CLAUDE.md` and `legacy/` (both untracked now), plus this design in `docs/`
2. Scaffold Vite, strict TypeScript, Vitest, `base: /rytmegymnastikk/`
3. Model, with tests
4. Scoring, with tests
5. Notation, with a test comparing its SVG to the legacy renderer's
6. Storage and audio
7. UI, styles and wiring
8. Fixes from a side-by-side browser check against the legacy file

Each step must pass tests and build. The fuller test list in step 2 of the v1 plan stays separate.

## Priorities (stated at approval)
- A pedagogical, logical app for drilling rhythm sight-reading and precision.
- Technical quality matters: no lag, accurate timing.
