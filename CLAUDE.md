# Rytmegymnastikk

A rhythm sight-reading trainer for musicians. You read freshly generated
rhythms in standard notation, tap them in time with a metronome, and get
per-note feedback on how early or late you were. Owner: Fuzzbin
(github.com/fuzzbin). He plays tenor saxophone in a woodwind orchestra
(classical, pop/rock, Latin, marching band) and built this to train
sight-reading, subdivision and playing at higher tempos.

He works in English and Norwegian. In Norwegian, use established English
technical terms (stack, build, commit), not Norwegian translations.

All text in the app is Norwegian (bokmål), with Norwegian music terms. The
app is called Rytmegymnastikk (the prototype was "Rhythm Dojo"). `legacy/` is
in English. The localStorage key keeps the old name so saved progress survives.

The layout no longer follows the prototype: see
`docs/superpowers/specs/2026-12-29-layout-a-design.md`. Notation, generator,
scoring and timing still match it, except the level ladder, quarter triplets
and triplet handling in the metronome and counting: see
`docs/superpowers/specs/2026-12-31-levels-arve-design.md`. There is also an
"Arve-modus" named after the orchestra's conductor, and a "Holdemodus" that
also scores note lengths (`2026-12-31-hold-mode-design.md`).

## Where this came from

v1 was prototyped in a claude.ai chat as a single self-contained HTML
artifact. That file is in `legacy/rhythm-dojo.html` and is the reference
implementation. It works and has been tested in a browser. **Port it, don't
redesign it.** Behaviour, look and feel should be identical after the port;
improvements come after, as separate steps.

The artifact link on claude.ai is not reachable from here, so always work
from `legacy/rhythm-dojo.html`.

## How the prototype works (read the file for details)

- **Time unit:** ticks, 12 per quarter note. Sixteenth 3, eighth 6, triplet
  eighth 4, dotted eighth 9, quarter 12, dotted quarter 18, half 24,
  dotted half 36, whole 48.
- **Meters:** 4/4, 3/4, 2/4, 2/2 (cut time, half-note beat) and 6/8
  (dotted-quarter beat). Each has bar, beat and subdivision lengths in ticks.
- **Patterns:** short strings like `"8 16 16"`, `"8r 8"`, `"4~ 8 8"`,
  `"8t 8t 8t"` (`r` rest, `~` tie to next, `t` triplet, `.` dotted), each
  with a span in beats (1 to 4) and a level (1 to 6). Separate pattern sets
  for simple and compound time.
- **Generator:** fills each bar beat by beat with weighted random patterns
  at or below the chosen level, respecting alignment rules (two-beat
  patterns on strong beats, etc). Requires at least one pattern from the
  current level and at least one onset per bar.
- **Events:** each note or rest gets tick, position in bar, beam group,
  `tiedFrom` and `onset` (a tied continuation is not an onset).
- **Notation:** custom SVG renderer on a single-line percussion staff:
  noteheads, stems, beams by beat with secondary beams and stubs, flags,
  rests, dots, ties, triplet numbers, time signature or cut-time symbol,
  barlines. Proportional spacing, bars packed into rows by container width.
  Optional counting syllables under notes ("1 e & a", "trip let"; 6/8
  counted 1 to 6), muted in parentheses for rests and tied notes.
- **Audio:** Web Audio, everything for a run is scheduled up front on a
  per-run GainNode (stopping = disconnect). Count-in, beat and subdivision
  clicks, a note sound for "Hear it" and the pick quiz.
- **Taps:** Space key or pointerdown on the pad. Tap time is
  `ctx.currentTime` corrected by event timestamp lag, minus a user tap-delay
  compensation (calibrated by tapping along to 16 clicks, median offset).
- **Scoring:** greedy nearest matching of taps to onsets within a window
  of `clamp(0.5 × shortest gap, 60–200 ms)`. Grades: perfect ≤35 ms, good
  ≤70 ms, ok within window, miss. Score subtracts for extra taps. Tips look
  at misses, misses after rests, extra taps on ties, off-beat vs on-beat
  bias, and overall rushing or dragging.
- **Feedback view:** coloured dot and ms offset under each note, tap marks
  on a timeline, moving playhead during the run.
- **Hear and pick mode:** plays a rhythm, shows it plus two distractors
  (one pattern swapped). Distractors must differ by onset signature, since
  rests and held notes sound the same.
- **Storage:** localStorage key `rhythm-dojo:v1` with settings, per
  meter+level score history, and pick-quiz stats. All access in try/catch.
- **Design:** cool paper sheet on a slate background, ink #1B2130, brass
  accent #8E6217, with dark-mode tokens. Fonts: Young Serif (display,
  numerals) and Atkinson Hyperlegible (UI). Respects reduced motion.

## Stack

- Vite + TypeScript (strict), no UI framework for now
- Vitest for unit tests
- vite-plugin-pwa (offline, installable on phone and iPad)
- Deploy to GitHub Pages with a GitHub Actions workflow. The repo is
  `fuzzbin/rytmegymnastikk`, so set Vite `base` to `/rytmegymnastikk/`.
  The app is called Rytmegymnastikk.

## Structure

- `src/model/`    rhythm types, pattern parsing, pattern sets, generator (pure, no DOM)
- `src/notation/` SVG renderer, tick-to-x mapping
- `src/audio/`    AudioContext, sounds, run scheduling, tap capture
- `src/scoring/`  tap matching, grades, tips (pure)
- `src/ui/`       settings, pad, results, hear-and-pick, progress panel
- `src/storage/`  persisted settings and stats

Keep model, scoring and notation free of DOM and audio dependencies so they
are testable and reusable.

## Plan

### v1 polish (now)

1. Scaffold Vite + TS + Vitest, port the prototype into the structure above
   with identical behaviour. Verify in the browser against the legacy file.
2. Tests: every generated bar sums exactly to the bar length for all meters
   and levels; pattern sums; scoring edge cases (extra taps, misses, taps
   during count-in, ties, triplets).
3. Mobile: Screen Wake Lock during runs, a hint about the iPhone silent
   switch muting Web Audio, calibration as part of first-run setup on
   touch devices, side-by-side music and pad on tablets in landscape, big
   pad within thumb reach on phones.
4. PWA setup and GitHub Pages deploy workflow.

### v2 (later, keep the model ready for it)

- MusicXML import: turn a part into the internal rhythm model (durations,
  rests, ties, dots, tuplets; pitches ignored).
- Photo of a sheet-music page → MusicXML via OMR (Audiveris, oemer/homr,
  or a vision model through the Claude API) behind a small serverless
  backend (possibly Vercel), with a correction step before training.
  Uploaded scores stay private to the user.
- Possibly microphone onset detection to play rhythms on the actual horn,
  and Web MIDI input.

Design the rhythm model so a generated exercise and an imported part are
the same type.

## Working agreements

- Small, focused commits with clear messages. Ask before pushing.
- Run tests and a build before calling a step done.
- When behaviour or notation changes on purpose, say so explicitly.
