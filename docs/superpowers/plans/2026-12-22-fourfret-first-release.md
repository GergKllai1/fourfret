# Fourfret First Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A free, phone-first website for practising bass scales and speed exercises on a fretboard, in time with a metronome that can speed up, grouped into routines.

**Architecture:** Pure TypeScript turns an exercise choice into timed notes and turns timed notes into scheduled events. A thin Web Audio player plays those events, and Svelte components draw them. User data is one JSON document in `localStorage`.

**Tech Stack:** Svelte 5.63, TypeScript 7.1, Vite 8.4, `@sveltejs/vite-plugin-svelte` 7.4, Vitest 5.1 with `@vitest/coverage-v8`, `svelte-check` 4.8, `vite-plugin-pwa` 2.0.

**Spec:** `docs/superpowers/specs/2026-12-22-fourfret-first-release-design.md`. Read its builder notes with every task.

## Global Constraints

- No UI, router or audio library. No runtime dependencies besides Svelte.
- Vite `base` is `/fourfret/`. Hash routes only.
- Strings 0 to 3 = E A D G, open MIDI 28, 33, 38, 43. Default highest fret 20; choices 20, 21, 22, 24.
- 12 ticks per quarter note, 48 per bar. 8ths = 6, triplets = 4, 16ths = 3.
- Tempo 40 to 200 BPM, default 60. Default climb `{ step: 5, everyLoops: 2, target: 100 }`.
- While playing, one solid dot jumps to the current note and the current string is coloured. No fades, pulses, sliding, or hints about the next note.
- Touch targets at least 44 px. Must work at 375 px, 820 px and 1280 px wide, in light and dark.
- User-facing text is plain English, sentence case, "practise" as the verb.
- **Commit gate:** the commit steps give the proposed message. Do not commit until the user approves, unless they chose to ship as a stack. No attribution lines in commit messages.
- Comments only for behaviour the code can't show.
- Run logic tests with `npx vitest run --coverage` and report uncovered lines in changed files.

## Review Focus

1. Browser storage is blocked or full: the app still works for this visit and says that changes aren't being saved. (Task 4)
2. A bookmarked link points to a deleted routine or an item that no longer exists: go to Home, no blank screen. (Task 6)
3. A saved item no longer fits the neck, because the highest fret was lowered or the fingering changed: use the lowest root that fits, no crash. (Task 2)
4. A user's routine has no items left: Play is disabled and the routine still opens for editing. (Tasks 4 and 8)
5. A phone call or screen lock interrupts the sound: playing stops cleanly, and Play works again on return. (Task 5)

## Files

| File | Responsibility |
|---|---|
| `src/lib/music/scales.ts` | Scale list, intervals, labels, descriptions, note names |
| `src/lib/music/routes.ts` | Fingering tables; places a route on the neck |
| `src/lib/music/exercises.ts` | Exercise types; turns a choice into a loop of timed notes |
| `src/lib/music/adjust.ts` | Rules for moving a note and saving a fingering |
| `src/lib/data.ts` | Stored types, validation, import merge |
| `src/lib/builtins.ts` | The four built-in routines |
| `src/lib/store.svelte.ts` | Reactive app data, saving, last-used settings |
| `src/lib/player/sequencer.ts` | Pure timing: count-in, clicks, notes, climb, end |
| `src/lib/player/player.svelte.ts` | Web Audio, wake lock, reactive playing state |
| `src/lib/router.svelte.ts` | Hash routes |
| `src/components/` | `Fretboard`, `Tab`, `TempoControls`, `ExerciseSettings`, `ScaleInfo` |
| `src/screens/` | `Home`, `Play`, `Adjust`, `EditRoutine` |

Tests sit next to the file they test, as `*.test.ts`.

---

### Task 1: Project setup, scales and routes

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/App.svelte`, `src/app.css`, `src/lib/music/scales.ts`, `src/lib/music/routes.ts`
- Modify: `.gitignore` (add `node_modules/`, `dist/`, `coverage/`)
- Test: `src/lib/music/routes.test.ts`

**Interfaces:**
- Produces, in `scales.ts`:
  - `type ScaleId = 'major' | 'minor' | 'minorPentatonic' | 'majorPentatonic' | 'blues' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'locrian'`
  - `SCALES: { id: ScaleId; label: string; intervals: number[]; sound: string; use: string }[]` in that order
  - `OPEN_STRINGS = [28, 33, 38, 43]`, `pitchClass(string: number, fret: number): number`
  - `noteNames(root: number, scale: ScaleId): string[]`, `ROOTS: { pc: number; label: string }[]`
- Produces, in `routes.ts`:
  - `type Range = 'oneOctave' | 'twoOctaves' | 'fullBox'`, `type RouteId = 'standard' | 'threePerString'`
  - `interface FretNote { string: number; fret: number; finger: number }`
  - `interface Fingering { id: string; name: string; updatedAt: string; scale: ScaleId; range: Range; route: RouteId; rootString: number; notes: { string: number; offset: number; finger: number }[] }`
  - `interface RouteChoice { root: number; scale: ScaleId; range: Range; route: RouteId }`
  - `buildRoute(choice: RouteChoice, maxFret: number, fingering?: Fingering): { rootString: number; rootFret: number; notes: FretNote[] } | null`, null when it doesn't fit
  - `availableRoots(choice: Omit<RouteChoice, 'root'>, maxFret: number, fingering?: Fingering): number[]`

- [ ] **Step 1: Set up the project** with scripts `dev`, `build`, `preview`, `test` (`vitest run`), `check` (`svelte-check`). `App.svelte` shows the name only. Run `npm run check && npm run build`; both pass.

- [ ] **Step 2: Write the failing tests**

```ts
const at = (n: FretNote[]) => n.map(x => `${x.string}:${x.fret}/${x.finger}`).join(' ')
const build = (root: number, scale: ScaleId, range: Range, route: RouteId = 'standard') =>
  buildRoute({ root, scale, range, route }, 20)
const G = 7, E = 4, F = 5, C = 0

test('G major, one octave is the box', () =>
  expect(at(build(G, 'major', 'oneOctave')!.notes)).toBe('0:3/2 0:5/4 1:2/1 1:3/2 1:5/4 2:2/1 2:4/3 2:5/4'))
test('G major, two octaves', () =>
  expect(at(build(G, 'major', 'twoOctaves')!.notes)).toBe(
    '0:3/1 0:5/1 0:7/3 0:8/4 1:5/1 1:7/1 1:9/3 1:10/4 2:7/1 2:9/3 2:10/4 3:7/1 3:9/1 3:11/3 3:12/4'))
test('G dorian moves the hand back one fret', () =>
  expect(at(build(G, 'dorian', 'oneOctave')!.notes)).toBe('0:3/1 0:5/3 0:6/4 1:3/1 1:5/3 2:2/1 2:3/2 2:5/4'))
test('G major, three per string', () =>
  expect(at(build(G, 'major', 'twoOctaves', 'threePerString')!.notes)).toBe(
    '0:3/1 0:5/2 0:7/4 1:3/1 1:5/2 1:7/4 2:4/1 2:5/2 2:7/4 3:4/1 3:5/2 3:7/4 3:9/1 3:11/3 3:12/4'))
test('open root is finger 0', () => expect(build(E, 'major', 'twoOctaves')!.notes[0]).toEqual({ string: 0, fret: 0, finger: 0 }))
test('the box never uses open strings', () => {
  expect(build(C, 'major', 'oneOctave')).toMatchObject({ rootString: 1, rootFret: 3 })
  expect(build(E, 'major', 'oneOctave')).toMatchObject({ rootString: 1, rootFret: 7 })
  expect(build(F, 'major', 'oneOctave')).toMatchObject({ rootString: 1, rootFret: 8 })
  expect(build(F, 'minor', 'oneOctave')).toMatchObject({ rootString: 0, rootFret: 1 })
})
test('G minor full box fills the gap with a one-fret stretch', () =>
  expect(build(G, 'minor', 'fullBox')!.notes).toContainEqual({ string: 3, fret: 2, finger: 1 }))
```

Also add these table-driven tests over every scale and every available root:
- one- and two-octave notes are exactly the scale's pitches in rising order, from root to root
- every fret is between 0 and 20
- for standard routes, `fret - finger + 1` changes by at most 3 between neighbours, ignoring finger 0
- `fullBox` contains every scale pitch between its lowest and highest note, once
- `threePerString` returns null for scales that don't have seven notes
- a fingering saved in G moves up two frets in A

- [ ] **Step 3: Run `npx vitest run`.** Expected: fails, `routes` missing.

- [ ] **Step 4: Implement both files.** Use these tables, written as `string:offset/finger`:

| Scale | One octave |
|---|---|
| major | `0:0/2 0:2/4 1:-1/1 1:0/2 1:2/4 2:-1/1 2:1/3 2:2/4` |
| minor | `0:0/1 0:2/3 0:3/4 1:0/1 1:2/3 1:3/4 2:0/1 2:2/3` |
| minorPentatonic | `0:0/1 0:3/4 1:0/1 1:2/3 2:0/1 2:2/3` |
| majorPentatonic | `0:0/2 0:2/4 1:-1/1 1:2/4 2:-1/1 2:2/4` |
| blues | `0:0/1 0:3/4 1:0/1 1:1/2 1:2/3 2:0/1 2:2/3` |
| dorian | `0:0/1 0:2/3 0:3/4 1:0/1 1:2/3 2:-1/1 2:0/2 2:2/4` |
| phrygian | `0:0/1 0:1/2 0:3/4 1:0/1 1:2/3 1:3/4 2:0/1 2:2/3` |
| lydian | `0:0/2 0:2/4 1:-1/1 1:1/3 1:2/4 2:-1/1 2:1/3 2:2/4` |
| mixolydian | `0:0/2 0:2/4 1:-1/1 1:0/2 1:2/4 2:-1/1 2:0/2 2:2/4` |
| locrian | `0:0/1 0:1/2 0:3/4 1:0/1 1:1/2 1:3/4 2:0/1 2:2/3` |

| Scale | Two octaves |
|---|---|
| major | `0:0/1 0:2/1 0:4/3 0:5/4 1:2/1 1:4/1 1:6/3 1:7/4 2:4/1 2:6/3 2:7/4 3:4/1 3:6/1 3:8/3 3:9/4` |
| minor | `0:0/1 0:2/1 0:3/2 0:5/4 1:2/1 1:3/2 1:5/4 2:2/1 2:4/1 2:5/2 2:7/4 3:4/1 3:5/2 3:7/1 3:9/3` |
| minorPentatonic | `0:0/1 0:3/1 0:5/1 0:7/3 1:5/1 1:7/1 1:10/4 2:7/1 2:9/3 3:7/1 3:9/3` |
| majorPentatonic | `0:0/1 0:2/1 0:4/1 0:7/4 1:4/1 1:7/4 2:4/1 2:6/1 2:9/4 3:6/1 3:9/4` |
| blues | `0:0/1 0:3/1 0:5/1 0:6/2 0:7/3 1:5/1 1:7/1 1:10/4 2:7/1 2:8/2 2:9/3 3:7/1 3:9/3` |
| dorian | `0:0/1 0:2/1 0:3/2 0:5/4 1:2/1 1:4/1 1:5/2 1:7/4 2:4/1 2:5/2 2:7/4 3:4/1 3:6/1 3:7/2 3:9/4` |
| phrygian | `0:0/1 0:1/2 0:3/4 1:0/1 1:2/1 1:3/2 1:5/4 2:2/1 2:3/1 2:5/2 2:7/4 3:4/1 3:5/2 3:7/1 3:9/3` |
| lydian | `0:0/1 0:2/1 0:4/1 0:6/3 0:7/4 1:4/1 1:6/1 1:7/2 1:9/4 2:6/1 2:8/3 2:9/4 3:6/1 3:8/3 3:9/4` |
| mixolydian | `0:0/1 0:2/1 0:4/3 0:5/4 1:2/1 1:4/1 1:5/2 1:7/4 2:4/1 2:6/1 2:7/2 2:9/4 3:6/1 3:7/2 3:9/4` |
| locrian | `0:0/1 0:1/2 0:3/1 0:5/3 0:6/4 1:3/1 1:5/1 1:7/3 1:8/4 2:5/1 2:7/1 2:8/2 2:10/4 3:7/1 3:9/3` |

Rules the tests don't fully determine:
- **Placing:** one octave and full box try the root on E and on A, and take the lowest hand position with every fret at 1 or higher. Two octaves always start on E, at the lowest fret from 0. A fingering stays on its `rootString`, at the lowest root fret where every fret is at least 0.
- **Fingers:** fret 0 is always finger 0. A saved finger 0 that lands on a higher fret becomes 1.
- **Full box:** the window starts at `rootFret + 1 - (first one-octave finger)` and is four frets wide. A scale note in the gap between two strings goes on the higher string, one fret below the window, finger 1.

Descriptions (`sound` / `use`):

| Scale | Sound | Use it for |
|---|---|---|
| Major | Bright and settled: the familiar do-re-mi. Most other scales are explained by comparing them to this one. | Basslines over major chords and songs in a major key. |
| Natural minor | Darker and more serious than major. | Rock, metal and pop in a minor key. |
| Minor pentatonic | Five strong notes that are hard to get wrong. | Rock, blues and funk riffs and fills. |
| Major pentatonic | Open and cheerful, like major without its two tensest notes. | Country, soul and pop lines over major chords. |
| Blues | Minor pentatonic plus one gritty "blue" note. | Blues and rock. Pass through the blue note rather than resting on it. |
| Dorian | Minor, but a little brighter. | Funk, soul and jazz over minor chords. |
| Phrygian | Dark and tense, with a Spanish flavour. | Metal and flamenco-style lines. |
| Lydian | Major with a dreamy, floating note. | Film-like and jazzy lines over major chords. |
| Mixolydian | Major with a bluesy edge. | Blues, funk and rock over dominant seventh chords. |
| Locrian | Unstable, it never quite settles. | Half-diminished chords in jazz, and heavy riffs. |

`noteNames` gives seven-note scales one letter each (G major has F♯, F major has B♭). Pentatonic and blues scales take their names from the matching major or minor scale, and the blue note is a flattened fifth. `ROOTS` labels: C, D♭, D, E♭, E, F, F♯, G, A♭, A, B♭, B.

- [ ] **Step 5: Run `npx vitest run --coverage && npm run check`.** Expected: pass.
- [ ] **Step 6: Commit** `feat: add scales and fretboard routes`

---

### Task 2: Exercises

**Files:**
- Create: `src/lib/music/exercises.ts`
- Test: `src/lib/music/exercises.test.ts`

**Interfaces:**
- Consumes: everything from Task 1
- Produces:

```ts
type Subdivision = 'eighths' | 'triplets' | 'sixteenths'
type Direction = 'upDown' | 'up' | 'down'
type Pattern = 'straight' | 'thirds' | 'fourths' | 'groupsOf3' | 'groupsOf4' | 'arpeggio'
type Exercise =
  | ({ kind: 'scale'; pattern: Pattern; direction: Direction; subdivision: Subdivision; fingeringId?: string } & RouteChoice)
  | { kind: 'chromatic'; order: [number, number, number, number]; startFret: number; subdivision: Subdivision }
  | { kind: 'spider'; startFret: number; subdivision: Subdivision }
  | { kind: 'openStrings' | 'stringCrossing'; subdivision: Subdivision }
interface TimedNote extends FretNote { ticks: number }
interface Loop { exercise: Exercise; shape: FretNote[]; notes: TimedNote[] }
buildLoop(exercise: Exercise, maxFret: number, fingerings: Fingering[]): Loop
availablePatterns(scale: ScaleId, range: Range): { id: Pattern; label: string }[]
exerciseTitle(exercise: Exercise): { title: string; subtitle: string }
```

`Loop.exercise` is the exercise actually used, after any correction to its root.

- [ ] **Step 1: Write the failing tests.** `g` is G major, one octave, straight, upDown, eighths.

```ts
const pos = (l: Loop) => l.notes.map(n => `${n.string}:${n.fret}`).join(' ')
const ticks = (l: Loop) => l.notes.reduce((a, n) => a + n.ticks, 0)

test('up and down does not repeat the top and ends on the root', () => {
  const l = buildLoop(g, 20, [])
  expect(l.notes).toHaveLength(15)
  expect(l.notes[14]).toMatchObject({ string: 0, fret: 3, ticks: 12 })
  expect(ticks(l)).toBe(96)
})
test('thirds', () => expect(pos(buildLoop({ ...g, pattern: 'thirds', direction: 'up' }, 20, [])))
  .toBe('0:3 1:2 0:5 1:3 1:2 1:5 1:3 2:2 1:5 2:4 2:2 2:5'))
test('two-octave arpeggio', () =>
  expect(buildLoop({ ...g, range: 'twoOctaves', pattern: 'arpeggio', direction: 'up' }, 20, []).notes).toHaveLength(9))
test('chromatic is 32 even notes, reversed on the way back', () => {
  const l = buildLoop({ kind: 'chromatic', order: [1, 3, 2, 4], startFret: 5, subdivision: 'triplets' }, 20, [])
  expect(l.notes.slice(0, 4).map(n => n.fret)).toEqual([5, 7, 6, 8])
  expect(l.notes.slice(16, 20)).toEqual([8, 6, 7, 5].map((fret, i) => ({ string: 3, fret, finger: [4, 2, 3, 1][i], ticks: 4 })))
  expect(ticks(l)).toBe(128)
})
test('spider', () => expect(pos(buildLoop({ kind: 'spider', startFret: 1, subdivision: 'eighths' }, 20, [])))
  .toBe('0:1 1:2 2:3 3:4 3:1 2:2 1:3 0:4'))
test('string crossing', () => expect(pos(buildLoop({ kind: 'stringCrossing', subdivision: 'eighths' }, 20, [])))
  .toBe('0:0 1:0 2:0 3:0 2:0 1:0'))
test('open strings play one bar each', () =>
  expect(buildLoop({ kind: 'openStrings', subdivision: 'eighths' }, 20, []).notes).toHaveLength(32))
test('arpeggio only for seven-note scales outside full box', () => {
  expect(availablePatterns('blues', 'oneOctave').map(p => p.id)).not.toContain('arpeggio')
  expect(availablePatterns('major', 'fullBox').map(p => p.id)).not.toContain('arpeggio')
  expect(availablePatterns('minorPentatonic', 'oneOctave').find(p => p.id === 'thirds')!.label).toBe('Skip one')
})
```

Also test:
- scale loops fill whole bars for all three subdivisions, all ranges and all patterns
- `down` is the exact reverse of `up`
- **Review focus 3:** a fingering whose notes don't fit at the chosen root gives the lowest root that fits; one that fits nowhere, or an unknown `fingeringId`, gives the standard route

- [ ] **Step 2: Run and see it fail,** `exercises` missing.
- [ ] **Step 3: Implement.** Up-sequences are index lists over the route: thirds `i, i+2`, fourths `i, i+3`, groups `i, i+1, …`, each stopping when the last index is reached. Arpeggio uses indices 0, 2, 4, 6 of each octave plus the final root. If a pattern isn't available for the scale and range, use `straight`. Titles: "G major" with "2 octaves, thirds, up and down"; "Chromatic 1-3-2-4" with "From fret 5".
- [ ] **Step 4: Run `npx vitest run --coverage && npm run check`.** Expected: pass.
- [ ] **Step 5: Commit** `feat: generate practice loops from exercises`

---

### Task 3: Adjusting a pattern

**Files:**
- Create: `src/lib/music/adjust.ts`
- Test: `src/lib/music/adjust.test.ts`

**Interfaces:**
- Consumes: `FretNote`, `Fingering`, `RouteChoice`, `pitchClass`
- Produces:
  - `isInScale(root: number, scale: ScaleId, string: number, fret: number): boolean`
  - `moveNote(notes: FretNote[], index: number, to: { string: number; fret: number }, choice: RouteChoice): FretNote[] | null`, null when outside the scale; never changes its input
  - `shiftBefore(notes: FretNote[], index: number): number | null`, the fret distance from the previous note when it is more than 4 and neither note is open
  - `toFingering(notes: FretNote[], placed: { rootString: number; rootFret: number }, choice: RouteChoice, name: string, id?: string): Fingering`

- [ ] **Step 1: Write the failing tests.** `n` is the G major two-octave route.

```ts
test('rejects notes outside the scale', () => expect(moveNote(n, 4, { string: 1, fret: 6 }, choice)).toBeNull())
test('moves only the chosen note', () => {
  const m = moveNote(n, 4, { string: 0, fret: 10 }, choice)!
  expect(m[4]).toEqual({ string: 0, fret: 10, finger: 1 })
  expect(m.filter((x, i) => i !== 4)).toEqual(n.filter((x, i) => i !== 4))
})
test('keeps the hand position when it can', () => expect(moveNote(n, 5, { string: 1, fret: 7 }, choice)![5].finger).toBe(3))
test('warns about a big shift', () => {
  expect(shiftBefore(moveNote(n, 4, { string: 3, fret: 2 }, choice)!, 4)).toBe(6)
  expect(shiftBefore(n, 4)).toBeNull()
})
test('an open string is never a big shift', () => expect(shiftBefore(moveNote(n, 4, { string: 2, fret: 0 }, choice)!, 4)).toBeNull())
test('saved fingering builds back to the same notes', () => {
  const f = toFingering(n, { rootString: 0, rootFret: 3 }, choice, 'Mine')
  expect(buildRoute(choice, 20, f)!.notes).toEqual(n)
})
```

- [ ] **Step 2: Run and see it fail.**
- [ ] **Step 3: Implement.** Hand position is the previous note's `fret - finger + 1`; for the first note use the next note's. Finger is `fret - position + 1`, or 1 if that isn't 1 to 4, or 0 on an open string.
- [ ] **Step 4: Run `npx vitest run --coverage && npm run check`.** Expected: pass.
- [ ] **Step 5: Commit** `feat: add pattern adjusting rules`

---

### Task 4: Routines and storage

**Files:**
- Create: `src/lib/data.ts`, `src/lib/builtins.ts`, `src/lib/store.svelte.ts`
- Test: `src/lib/data.test.ts`, `src/lib/store.test.ts`

**Interfaces:**
- Consumes: `Exercise`, `Fingering`, `buildLoop`
- Produces, in `data.ts`:

```ts
interface Climb { step: number; everyLoops: number; target: number }
interface Item { id: string; exercise: Exercise; minutes: number; bpm: number; climb: Climb | null }
interface Routine { id: string; name: string; updatedAt: string; items: Item[] }
interface Settings { maxFret: 20 | 21 | 22 | 24; theme: 'system' | 'light' | 'dark'; noteVolume: number; clickVolume: number }
interface AppData { version: 1; routines: Routine[]; fingerings: Fingering[]; settings: Settings; lastUsed: Record<string, Item> }
emptyData(): AppData
parseData(raw: string): AppData | null
mergeImport(current: AppData, imported: AppData): AppData
```

- In `builtins.ts`: `BUILTINS: Routine[]` with fixed ids `warm-up`, `learn-a-scale`, `build-speed`, `daily-practice`, and item ids such as `learn-a-scale-1`. Contents are in the spec.
- In `store.svelte.ts`: `createStore(storage: Pick<Storage, 'getItem' | 'setItem'> | null)` returning an object with
  - reactive `data: AppData`, `notice: string | null`, `routines: Routine[]` (built-ins first)
  - `routine(id)`, with last-used settings applied to built-ins; `isBuiltin(id)`
  - `updateItem(routineId, item)`: user routines are edited; built-ins write `lastUsed`
  - `copyRoutine(id): Routine`, `saveRoutine(routine)`, `deleteRoutine(id)`, `saveFingering(f)`, `deleteFingering(id)`, `updateSettings(partial)`, `exportJson(): string`, `importJson(raw): boolean`
  - and `store`, the app's one instance

- [ ] **Step 1: Write the failing tests**
  - `parseData` round-trips `emptyData()` and a full example. It returns null for: text that isn't JSON; `version: 2`; `bpm: 20`; `minutes: 0`; an unknown scale; `order: [1, 1, 2, 3]`; a fingering with a note outside its scale; a string index of 4.
  - `mergeImport`: the newer `updatedAt` wins per `id` in both directions, new entries are added, settings and `lastUsed` stay the current ones.
  - Every built-in item builds a loop at `maxFret` 20, and the routine minutes are 5, 10, 12 and 15.
  - Changing a built-in item leaves `BUILTINS` untouched, and the change is there after creating a new store on the same storage.
  - Editing a user routine updates `updatedAt`.
  - Deleting a fingering removes `fingeringId` from items that use it, in routines and in `lastUsed`.
  - Unreadable stored text is copied to `fourfret-broken`, and the store starts empty with a notice.
  - A failed `importJson` returns false and changes nothing.
  - **Review focus 1:** with `null` storage, or a `setItem` that throws, edits still work in memory and `notice` is "Changes can't be saved in this browser. Export them to keep them."
  - **Review focus 4:** a user routine with no items survives saving, loading and export.

- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement.** Storage key `fourfret`. Validate with plain functions, no schema library. Reading `window.localStorage` can itself throw, so catch that when creating `store`. New ids come from `crypto.randomUUID()`. Copies are named "Warm-up (copy)". Defaults: `maxFret` 20, theme `system`, note volume 0.7, click volume 0.7.
- [ ] **Step 4: Run `npx vitest run --coverage && npm run check`.** Expected: pass.
- [ ] **Step 5: Commit** `feat: store routines and settings in the browser`

---

### Task 5: Timing and sound

**Files:**
- Create: `src/lib/player/sequencer.ts`, `src/lib/player/player.svelte.ts`
- Test: `src/lib/player/sequencer.test.ts`

**Interfaces:**
- Consumes: `Loop`, `Climb`, `OPEN_STRINGS`
- Produces, in `sequencer.ts`:

```ts
type PlayEvent =
  | { type: 'click'; time: number; accent: boolean; countIn: boolean }
  | { type: 'note'; time: number; duration: number; index: number }
  | { type: 'tempo'; time: number; bpm: number }
  | { type: 'done'; time: number }
class Sequencer {
  constructor(options: { notes: TimedNote[]; bpm: number; climb: Climb | null; seconds: number; startTime: number })
  advance(until: number): PlayEvent[]
  setBpm(bpm: number): void
  setClimb(climb: Climb | null): void
  held: boolean
}
```

- In `player.svelte.ts`: `player` with reactive `playing`, `countIn`, `index`, `bpm`, `held`, and methods `play(loop: Loop, options: { bpm: number; climb: Climb | null; minutes: number; onDone: () => void }): Promise<void>`, `stop()`, `setBpm(bpm)`, `setClimb(climb)`, `setHeld(held)`, `setVolumes(note, click)`

- [ ] **Step 1: Write the failing tests**
  - At 60 BPM from time 0: clicks at 0, 1, 2, 3 are the count-in, with the accent on 0. The first note is at 4 and the second at 4.5.
  - Calling `advance` in 0.1 s steps gives exactly the same events as one large call.
  - With `{ step: 5, everyLoops: 2, target: 68 }`, tempo events come after loops 2 and 4 with 65 then 68, and none after that.
  - With `held` true no climb happens, and held loops don't count towards the next one.
  - `setBpm(120)` between two notes takes effect at the next note, not in the middle of the current one.
  - `done` comes at the end of the loop during which `seconds` ran out, never mid-loop, and nothing follows it.
  - A loop of 128 ticks keeps the accent every 48 ticks across loops.

- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement `Sequencer`.** Walk tick by tick, adding `60 / bpm / 12` seconds per tick. `seconds` counts from the first loop, after the count-in. A tempo set by the user becomes the base for the next climb step; a tempo above the target never climbs.
- [ ] **Step 4: Run `npx vitest run --coverage`.** Expected: pass, `sequencer.ts` fully covered.
- [ ] **Step 5: Implement `player`.** A 25 ms timer calls `advance(currentTime + 0.1)` and schedules the sound. Events also go in a queue; `requestAnimationFrame` applies each one when `currentTime - (outputLatency || 0)` reaches its time.
  - Click: short oscillator blip, higher on the accent.
  - Bass: sawtooth plus sine through a low-pass filter that closes quickly, with a plucked decay ending at `duration`.
  - Create and resume the `AudioContext` inside `play`. Set `navigator.audioSession.type = 'playback'` where it exists.
  - Request a wake lock on play and release it on stop. A refused wake lock is ignored.
  - Stop when the page is hidden.
  - **Review focus 5:** stop if the context changes to `interrupted` or `suspended` while playing. `play` resumes the context, or makes a new one if it is closed.
- [ ] **Step 6: Try it** with a temporary button in `App.svelte`: G major at 60 and at 160 BPM, steady click, no drift between sound and `index`. Remove the button. Run `npm run check`.
- [ ] **Step 7: Commit** `feat: add metronome and bass player`

---

### Task 6: Play screen

**Files:**
- Create: `src/lib/router.svelte.ts`, `src/components/Fretboard.svelte`, `src/components/Tab.svelte`, `src/components/TempoControls.svelte`, `src/screens/Play.svelte`, `src/screens/Home.svelte` (list of routines only)
- Modify: `src/App.svelte`, `src/app.css`
- Test: `src/lib/router.test.ts`

**Interfaces:**
- Consumes: `store`, `player`, `buildLoop`, `exerciseTitle`
- Produces:
  - `type Screen = { name: 'home' } | { name: 'play' | 'adjust'; routineId: string; item: number } | { name: 'edit'; routineId: string }`
  - `parseHash(hash: string, findRoutine: (id: string) => Routine | undefined): Screen`, `href(screen: Screen): string`, reactive `router.screen`
  - `Fretboard` props: `shape: FretNote[]`, `current: FretNote | null`, `playing: boolean`, `orientation: 'vertical' | 'horizontal'`, `root: number | null`, and for Task 7 `selectable?: (string: number, fret: number) => boolean`, `onselect?: (string: number, fret: number) => void`, `maxFret: number`
  - `Tab` props: `notes: FretNote[]`, `index: number`, `onselect?: (index: number) => void`

- [ ] **Step 1: Write the failing router tests.** `#/play/warm-up/1` parses and `href` round-trips. **Review focus 2:** an unknown routine, `#/play/warm-up/99`, `#/play/warm-up/x`, an empty hash and `#/nonsense` all give `home`.
- [ ] **Step 2: Run, see them fail, implement the router, see them pass.**
- [ ] **Step 3: Build the components.** Copy the look of `calm-fretboard.html` version 2 and the layout and colours of `fretboard-first.html`; both are in `.superpowers/brainstorm/89868-1797963854/content/`.
  - Fretboard: SVG showing the frets in use plus one either side, with fret numbers. Stopped: all finger numbers visible. Playing: only the current dot has a number.
  - Tab: moves in steps so the current note stays in view, without smooth scrolling.
  - `TempoControls`: − and +, BPM, Keep tempo / Speed up, and when speeding up the step (2, 5, 10), loops (1, 2, 4, 8), target (80 to 200 in tens) and Hold.
- [ ] **Step 4: Build `Play`.** Back link, "2 of 4", title and subtitle, the fretboard, the tempo controls, Play/Stop. Below 900 px: vertical fretboard with Show tab. From 900 px: horizontal fretboard above the tab. During the count-in, show the first note.
  - When an item ends, go to the next one and play it; after the last one, stop and show "Routine done".
  - Changes go through `store.updateItem`. A tempo reached by climbing is not saved.
  - Leaving the screen stops the player.
  - Keyboard: Space, H, up and down, ignored while a dialog or a form field has focus.
- [ ] **Step 5: Check it in Chrome** at 375, 820 and 1280 px, light and dark, while playing: no sideways scrolling, Play visible without scrolling at 375 × 667, only the dot and the string change. Run `npx vitest run && npm run check`.
- [ ] **Step 6: Commit** `feat: add play screen`

---

### Task 7: Exercise settings, scale info and adjusting

**Files:**
- Create: `src/components/ExerciseSettings.svelte`, `src/components/ScaleInfo.svelte`, `src/screens/Adjust.svelte`
- Modify: `src/screens/Play.svelte`, `src/App.svelte`

**Interfaces:**
- Consumes: `availableRoots`, `availablePatterns`, `moveNote`, `shiftBefore`, `toFingering`, `isInScale`, `noteNames`, `store`
- Produces: `ExerciseSettings` props `exercise: Exercise`, `onchange: (exercise: Exercise) => void`, reused by Task 8

- [ ] **Step 1: `ExerciseSettings`,** a native `<dialog>` opened by tapping the title. Scale items: scale, root, range, route, pattern, direction, subdivision. Other kinds: only their own settings; the finger order is one select with all 24 orders.
  - Roots that don't fit are disabled. Changing the scale or range drops a `fingeringId` that no longer belongs, and moves to the lowest root that fits if needed.
  - The route list shows the built-in routes that apply, then saved fingerings for that scale and range, each with rename and delete.
- [ ] **Step 2: `ScaleInfo`,** a "?" button and native `<dialog>`: sound, notes in the chosen key, steps in words, use.
- [ ] **Step 3: `Adjust`,** opened from Play for scale items except full box. Tap a note in the tab, then a spot on the fretboard. Only scale notes respond, the root is coloured, and the rest are small dots.
  - A big shift shows "Big shift: 6 frets from the note before."
  - Buttons: Reset, and "Save as mine" with a name field. Saving from a built-in routine copies the routine first, then opens the copy on the same item. Saving over an existing fingering keeps its id.
- [ ] **Step 4: Check it in Chrome** at 375 and 1280 px: change G major to A minor pentatonic; adjust a note, save, play it, then change the root and see it move; delete the fingering and see the standard route return. Run `npx vitest run && npm run check`.
- [ ] **Step 5: Commit** `feat: add exercise settings and pattern adjusting`

---

### Task 8: Home, routine editor and settings

**Files:**
- Create: `src/screens/EditRoutine.svelte`
- Modify: `src/screens/Home.svelte`, `src/App.svelte`

**Interfaces:**
- Consumes: `store`, `ExerciseSettings`, `exerciseTitle`

- [ ] **Step 1: `Home`.** Recommended routines, then "Your routines", each with its total minutes, Play, and Edit or "Copy and edit". "New routine" makes an empty one and opens it. **Review focus 4:** Play is disabled for a routine with no items, with the text "Add an exercise first".
  - Settings: theme, highest fret, note volume, click volume, export, import. Next to export: "Your routines are saved only in this browser. Export them to keep a copy or move them to another device."
  - Export downloads `fourfret-YYYY-MM-DD.json`. A failed import says "That file isn't a Fourfret export. Nothing was changed."
  - `store.notice` shows at the top of every screen.
- [ ] **Step 2: `EditRoutine`.** Name, item list with up, down, remove, minutes (1 to 30), tempo, climb and `ExerciseSettings`. "Add exercise" offers the five kinds with their defaults: scales start on Keep tempo, chromatic and spider on Speed up. Delete routine asks first.
  - Finger exercises show "Stop if anything hurts, and rest." here and on Play.
- [ ] **Step 3: Check it in Chrome** at 375, 820 and 1280 px: copy Warm-up, reorder, change minutes, play it, reload, and it is still there. Export, delete it, import, and it is back. Import a text file and nothing changes. Run `npx vitest run && npm run check`.
- [ ] **Step 4: Commit** `feat: add routine editor and settings`

---

### Task 9: Install, publish and try on real devices

**Files:**
- Create: `.github/workflows/deploy.yml`, `public/` icons, `README.md` (what it is, how to run, how to deploy)
- Modify: `vite.config.ts`, `index.html`

- [ ] **Step 1: Add `vite-plugin-pwa`** with `registerType: 'autoUpdate'`, name "Fourfret", `display: 'standalone'`, `start_url` and `scope` `/fourfret/`, and 192, 512, maskable and Apple touch icons. An update must not reload the page while playing.
- [ ] **Step 2: Add the workflow.** On pull requests and pushes to `main`: `npm ci`, `npm run check`, `npx vitest run`, `npm run build`. On `main` also publish `dist` to GitHub Pages with the official Pages actions, at their current versions.
- [ ] **Step 3: Check it** with `npm run build && npm run preview`: it opens at `/fourfret/`, and again with the network off.
- [ ] **Step 4: Commit** `build: publish to github pages as an installable app`
- [ ] **Step 5: Ask the user before publishing.** With their go-ahead: create the public repo `fourfret` on their personal GitHub account, set Pages to "GitHub Actions", push, and confirm the live address loads.
- [ ] **Step 6: The user tries it** on an iPhone, an Android phone and a tablet: sound with the iPhone's ring switch on silent, timing at 60 and 160 BPM, the screen staying on, adding it to the home screen, and the two-octave fingerings on a real bass. Fix what they find; fingering fixes only change the tables in Task 1.
