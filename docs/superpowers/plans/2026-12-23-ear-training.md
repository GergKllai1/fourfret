# Ear training Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A page where a guitar loops a few chords and you name the key and the chords.

**Architecture:** Pure logic in `src/lib/ear/` (loops, answers, a round). The existing player learns to play guitar chords next to bass notes. One new screen, `Ear.svelte`, at `#/ear`, reached from the main page.

**Tech Stack:** Svelte 5 runes, TypeScript, Vite, vitest, Web Audio. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-23-ear-training-design.md`

## Global Constraints

- Nothing is saved: `AppData`, `data.ts` and `store.svelte.ts` don't change.
- One strum per chord, one chord per bar (48 ticks). Tempo starts at 70 BPM. A round is five loops.
- Style labels: Mix, Pop, Rock, Blues, Metal, Surprise me. Level labels: Easy, Hard. Section names: Practice, Ear training. Tile and page title: Guess the chords.
- Comments only for what the code can't show. Smallest working solution, no speculative options.
- Each commit passes `npm run check`, `npm test` and `npm run build`. Conventional Commits, no attribution lines.
- Run changed tests with `npx vitest run --coverage` and cover the behaviour in the changed files.

## Review Focus

- Tapping Next or changing the style while a loop plays or is still loading: the old loop stops and only the new one is heard. (Task 3, checked in the browser; Task 2 tests a chord loop replacing a bass loop)
- Enharmonic answers: A♯ picked on Hard for a B♭ chord is right. (Task 1)
- Leaving the page during a loop stops the sound. (Task 3)
- Picking after a check never changes an answer that is already right. (Task 1)
- A failed guitar download: Play tries again, and the bass is unaffected. (Task 2)

## Delivery

| # | Branch | Title | Contents |
|---|---|---|---|
| 1 | `docs/ear-training-design` | `docs: add the ear training design and plan` | spec, plan |
| 2 | `feat/ear-loops` | `feat: add chord loops and answers for ear training` | Task 1 |
| 3 | `feat/guitar-sound` | `feat: play guitar chords` | Task 2 |
| 4 | `feat/ear-training` | `feat: add ear training` | Task 3 |
| 5 | `docs/remove-ear-training-docs` | `docs: remove the ear training design and plan` | deletes both |

---

### Task 1: Loops, answers and rounds

**Files:**
- Create: `src/lib/ear/loops.ts`, `src/lib/ear/round.svelte.ts`
- Test: `src/lib/ear/loops.test.ts`, `src/lib/ear/round.test.ts`
- Modify: `src/lib/music/scales.ts` (export `CHROMATIC`)

**Produces:**
```ts
// loops.ts
export type ChordType = 'major' | 'minor' | 'seventh' | 'power'
/** `root` is a pitch class, 0 for C. */
export interface Chord { root: number; type: ChordType }
export type Style = 'pop' | 'rock' | 'blues' | 'metal' | 'surprise'
export const STYLES: Record<Style | 'mix', string>            // labels, Mix first, Surprise me last
export interface Question {
  id: string            // style and loop as written, the same in every key
  style: Style
  root: number          // pitch class of the home note
  scale: ScaleId        // for spelling
  chords: Chord[]
  homes: Chord[]        // accepted home chords, the main one first
  choices: Chord[]      // the six for Easy
}
export function ask(style: Style | 'mix', previous?: string, random?: () => number): Question
export const typesFor: (style: Style) => ChordType[]           // pop, surprise: major, minor; blues: + seventh; rock, metal: power
export function chordName(chord: Chord, key?: Pick<Question, 'root' | 'scale'>): string  // "Em", "A7", "F♯"; sharps without a key
export function keyText(question: Question): string            // "Key: G major", "Key: A minor", "Key: A blues", "Home note: A"

// round.svelte.ts
export const LOOPS_PER_ROUND = 5
export type Level = 'easy' | 'hard'
export interface Slot { answer: Chord | null; state: 'open' | 'right' | 'wrong' | 'shown' }
export class Round {
  constructor(style: Style | 'mix', level: Level, random?: () => number)
  readonly level: Level
  question: Question; slots: Slot[]; selected: number; number: number /* 1 to 5 */; firstTry: number; finished: boolean
  get full(): boolean      // every slot has an answer
  get solved(): boolean    // every slot is right or shown
  select(slot: number): void
  pick(chord: Chord): void
  check(): void
  showAnswer(): void
  next(): void             // a new question, or finished after the fifth
}
```

Loops are written as text in one key and moved to a random root. Per style, groups of `{ home, scale, choices, loops }`; a loop may name a second accepted home.

| Style | Home, scale | Choices | Loops (second home) |
|---|---|---|---|
| pop | G, major | G Am Bm C D Em | G D Em C; G Em C D; G C G D; G C Em D; G Em D C; Em C G D (Em); Am D G C; C D Bm Em (Em) |
| rock | A, minor | A C D E F G | A G D A (D); A D E D; A E D A; A D A E; A C D A; A G D E; A G F G; A F G A |
| blues | A7, minor | A7 B7 C7 D7 E7 G7 | A7 D7 A7 E7; A7 D7 E7 D7; A7 A7 D7 E7; A7 E7 D7 A7; A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7 |
| blues | Am, minor | Am C Dm E7 F G | Am Dm Am E7; Am G F E7; Am F E7 Am |
| metal | E, phrygian | E F G B C D | E C D E; E D C D; E F E D; E G D C (G); E D C B; E G F E; E F G F; E C G D (G) |
| surprise | G, major | G Am Bm C D Em | every four-chord loop that starts on G without the same chord twice in a row; second home Em when Em is in it |
| surprise | Em, minor | the same six | the same, starting on Em; second home G when G is in it |

Rock and metal chords are type `power`. Mix draws one of the four real styles, then a loop. A style draws evenly from all its loops, leaving out `previous`.

Round rules: on Hard, slot 0 is the home chord and the loop's chords follow; on Easy the slots are the loop's chords. `pick` ignores right and shown slots, sets the selected one to `open`, and selects the next slot that is empty or wrong, wrapping around. `check` does nothing until `full`; it marks each open slot, selects the first wrong one, and adds to `firstTry` when the first check of a question is all right. `showAnswer` puts the answer in every slot that isn't right and marks it `shown`; home shows `homes[0]`.

- [ ] **Step 1: Write the failing tests**, one per line:
  - every real style has eight loops, surprise has 250, each `id` is unique
  - every loop's chords and homes are among its choices, and each choice is a step of its scale (so `chordName` never falls back)
  - surprise loops: four chords, start on `homes[0]`, no neighbours equal, relative home accepted exactly when it is in the loop
  - `ask` moves the loop: with a `random` that gives root 7, pop's first loop is G D Em C by `chordName`; with root 10 it is `B♭ F Gm E♭`
  - `ask('mix')` never gives surprise; `ask(style, previous)` never repeats `previous`
  - `keyText` gives the four forms above
  - `chordName({ root: 10, type: 'minor' })` is `A♯m`
  - Easy has 4 slots for a four-chord loop, Hard has 5
  - right answers on the first check: `solved`, `firstTry` 1; right on the second check: `firstTry` 0
  - a wrong slot can be picked again, a right one can't; the selection moves as described
  - Hard accepts both homes, and rejects G for G7 in blues
  - `showAnswer` solves without counting, also when some were right
  - `check` with an empty slot does nothing
  - `next` five times: `number` runs 1 to 5, then `finished`
- [ ] **Step 2:** `npx vitest run src/lib/ear` → fails, modules missing
- [ ] **Step 3:** Implement both files
- [ ] **Step 4:** `npx vitest run src/lib/ear --coverage` passes; `npm run check` has 0 errors
- [ ] **Step 5:** Commit `feat: add chord loops and answers for ear training`

### Task 2: Guitar sound

**Files:**
- Create: `src/lib/player/recordings.ts` (moved out of `bass.ts`), `src/lib/player/guitar.ts`, `src/assets/guitar/clean/*.mp3`, `src/assets/guitar/power/*.mp3` (supplied by the controller, named by MIDI note)
- Modify: `src/lib/player/bass.ts`, `src/lib/player/player.svelte.ts`, `src/components/Volume.svelte` (label "Bass" → "Notes"), `src/screens/Settings.svelte` (credit), `README.md` (credit)
- Test: `src/lib/player/recordings.test.ts` (from `bass.test.ts`), `src/lib/player/guitar.test.ts`, `src/lib/player/player.test.ts`

**Consumes:** `Chord` from Task 1.

**Produces:**
```ts
// recordings.ts
export interface Recording { midi: number; buffer: AudioBuffer; start: number }
export function soundStart(samples: Float32Array, sampleRate: number): number
export const closest: (recordings: Recording[], midi: number) => Recording
export function loadRecordings(ctx: BaseAudioContext, files: Record<string, string>): Promise<Recording[]>
export function playRecording(ctx: BaseAudioContext, out: AudioNode, recordings: Recording[], midi: number, time: number, duration: number): void
// bass.ts
export const loadBass: (ctx: BaseAudioContext) => Promise<Recording[]>
// guitar.ts
export interface Guitar { clean: Recording[]; power: Recording[] }
export const loadGuitar: (ctx: BaseAudioContext) => Promise<Guitar>
export function voicing(chord: Chord): number[]   // MIDI notes, lowest first; a power chord is only its root
export function playChord(ctx: BaseAudioContext, out: AudioNode, guitar: Guitar, chord: Chord, time: number, duration: number): void
// player.svelte.ts
createPlayer(makeContext?, load = loadBass, loadChords = loadGuitar)
player.play(loop: Loop | { chords: Chord[] }, options: PlayOptions): Promise<void>
```

- Root between 40 and 51. Clean voicings from the root: 40 to 44 → 0 7 12 16 19 24; 45 to 51 → 0 7 12 16 19. Minor has 15 for 16, seventh has 10 for 12. Strings start 22 ms apart and all end together.
- `play` loads only the instrument it needs, and keeps each one once loaded. A chord lasts `TICKS_PER_BAR`.
- Settings text: `Bass recorded by Andrea Biasior for FreePats. Clean guitar by FreePats. Distorted guitar made from recordings by FreePats and Guitar-TECHS (Pedroza et al.), prepared by Matt Hartman and changed for Fourfret, under CC BY 4.0.` with links on Guitar-TECHS (https://zenodo.org/records/14963133), Matt Hartman (https://github.com/hartmamt/riffsmith) and CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). README's Licence section says the same, and that the distorted guitar is not under the MIT licence.

- [ ] **Step 1: Write the failing tests**
  - `voicing` of E major `[40, 47, 52, 56, 59, 64]`, A minor `[45, 52, 57, 60, 64]`, E seventh `[40, 47, 50, 56, 59, 64]`, D♯ power `[51]`
  - every root and type: lowest note has the chord's root, all notes within 40 to 70
  - the player plays a chord loop: 5 sources for one A minor bar, `index` moves to the next chord after one bar, and the bass is never loaded
  - a failed guitar download sets `failed`, the next `play` loads it again, and a bass loop still plays
  - a chord loop replaces a playing bass loop: one timer left
- [ ] **Step 2:** `npx vitest run src/lib/player` → the new tests fail
- [ ] **Step 3:** Implement; the existing bass tests keep passing with only their imports changed
- [ ] **Step 4:** `npx vitest run --coverage`, `npm run check`, `npm run build`; the build's precache list contains the guitar files
- [ ] **Step 5:** Commit `feat: play guitar chords`

### Task 3: The page

**Files:**
- Create: `src/screens/Ear.svelte`
- Modify: `src/lib/router.svelte.ts`, `src/App.svelte`, `src/screens/Home.svelte`, `README.md` (one sentence)
- Test: `src/lib/router.test.ts`

**Consumes:** Task 1's `Round`, `STYLES`, `typesFor`, `chordName`, `keyText`; Task 2's `player.play({ chords }, options)`.

**Produces:** `Screen` gets `{ name: 'ear' }`, linked as `#/ear`.

- Page, top to bottom: nav (Home, Volume); title with `n of 5`; Style and Level selects; key text on Easy; slots in rows of four; the picker; Check and Show answer; Play with the tempo field. On Hard a "Home chord" slot sits above the loop ("Home note" for rock and metal), and the picker is 12 roots, with major/minor/7 buttons when the style has more than one type.
- Style, level and tempo live in a `<script module>`, so they last until the app is closed. Changing style or level starts a new round.
- Once solved, Check and Show answer make way for Next. A loop that was playing goes on: Next starts the new one. After the fifth: `4 of 5 right on the first check.` and Another round.
- Slots show state with text or a mark as well as colour, and have an `aria-label` such as `Chord 2: Em, wrong`. The playing chord has `aria-current`. Results go to an `aria-live` line: `All right!`, `2 of 4 right. Change the others and check again.`
- The sound's failure message is the Play screen's: `The sound couldn’t start. Tap Play again.`
- Space plays and stops, as on the Play screen. Leaving the page stops the player. Count-in follows the setting.
- Main page: heading "Practice" above the routines and "Ear training" above a tile "Guess the chords" with "Name the key and the chords of a guitar loop, with your bass in hand". The intro mentions ear training. On phones a routine's page still shows only the routine.

- [ ] **Step 1:** Add `{ name: 'ear' }` to the round-trip test in `router.test.ts`; run it → fails
- [ ] **Step 2:** Implement the route, the page and the main page
- [ ] **Step 3:** `npx vitest run --coverage`, `npm run check`, `npm run build`
- [ ] **Step 4:** Check in a browser at 320, 390 and 1200 px: Easy, Hard, the 12 bars, wrong and right answers, the end of a round, Next and style changes while playing, leaving while playing, no sideways scrolling
- [ ] **Step 5:** Commit `feat: add ear training`
