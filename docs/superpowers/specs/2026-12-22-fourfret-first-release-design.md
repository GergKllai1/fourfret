# Fourfret: first release

## Summary

A free website for practising scales and speed exercises on 4-string bass. It shows where your finger goes on a fretboard, in time with a metronome that can speed up, and strings exercises together into routines.

## Overview

**Exercises** (`src/lib/music/`): turns a choice such as "G major, 1 octave, thirds" into a list of timed notes, each with string, fret and finger. Pure TypeScript with no screen or sound code.

**Player** (`src/lib/player/`): plays that list with a click and a bass sound, loops it, and raises the tempo. The audio clock is the only clock; the screen follows it.

**Screens** (`src/screens/`): Svelte 5 components for choosing a routine, playing, adjusting a pattern and editing a routine.

**Storage** (`src/lib/storage.ts`): keeps the user's routines, fingerings and settings in the browser, and exports and imports them as one file.

**Hosting**: a public GitHub repo, built and published to GitHub Pages by a GitHub Actions workflow.

```mermaid
flowchart LR
  Choice[Routine item] --> Exercises --> Notes[Timed notes] --> Player
  Player --> Sound
  Player --> Fretboard[Fretboard and tab]
  Adjust[Adjust pattern] --> Storage
  Edit[Edit routine] --> Storage
  Storage --> Choice
```

## Data model

Everything is JSON in the browser's `localStorage`. The built-in routines and exercises are code and are never stored.

**Routine**

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | text | |
| `updatedAt` | ISO time | Decides which copy wins on import |
| `items` | list of Item | In playing order |

**Item** (inside a routine)

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `exercise` | Exercise choice | Kind plus its settings, see builder notes |
| `minutes` | number | 1 to 30 |
| `bpm` | number | Starting tempo in quarter notes, 40 to 200 |
| `climb` | object or null | `{ step, everyLoops, target }`. Null means keep the tempo |

**Fingering** (an adjusted pattern)

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | text | Default: "My G major, 1 octave" |
| `updatedAt` | ISO time | As above |
| `scale`, `range`, `route` | text | The pattern it was made from |
| `rootString` | 0 to 3 | 0 is the E string |
| `notes` | list | `{ string, offset, finger }`. `offset` is frets from the root, so the pattern moves when the root changes |

## Check these

| Decision | Instead of | Trade-off accepted | Undo |
|---|---|---|---|
| Storage: `localStorage` | IndexedDB, which I mentioned earlier | About 5 MB, plenty for text but not for recordings | rework |
| Exercises: two-octave and one-octave fingerings are written by hand per scale, and checked by a test | Working them out with an algorithm | About 20 small tables to write, and you should try them on your bass | rework |
| Adjusting: moving a note moves only that note | Re-routing everything after it, as I first suggested | You may need to move a few notes yourself | rework |
| Adjusting: a saved fingering follows root changes but belongs to one scale | Carrying it over to other scales, as I first suggested | Adjust each scale separately | rework |
| Adjusting: a note can move to any note of the scale, even if the scale is then no longer in order | Only the same pitch in another place | Thirds and the other patterns follow your order, so they may no longer be true thirds | cheap |
| Adjusting: saved fingerings are reusable and sit in the route list next to the built-in ones | A separate screen to manage them | You rename and delete them from that list | cheap |
| Adjusting: notes far from the previous one are allowed, with a warning | Blocking them | Users can save awkward patterns | cheap |
| Player: climbing means +N BPM every M loops up to a target | Also offering bursts and "two up, one back" | Those two speed methods come later | cheap |
| Player: finger exercises loop without a gap; only scales let the last note ring to the end of the bar | One rule for all | In some exercises the loop starts mid-bar | cheap |
| Player: the default climb is +5 every 2 loops, and "Build speed" is 12 minutes | Every 4 loops and 10 minutes, as I first suggested | Quicker steps, but 60 to 100 BPM fits in a 4-minute item instead of stopping around 80 | cheap |
| Player: your own routine saves changes made while playing, but not the tempo reached by climbing | Asking to save | The next session starts from your chosen tempo again | cheap |
| Player: when an item's minutes are up, it finishes the loop, then moves on after a one-bar count-in | Waiting for a tap | You can't linger without pressing Hold or going back | cheap |
| Player: bass notes sound by default, with separate volumes for notes and click | Click only | Synthesised sound, not a sampled bass | cheap |
| Screens: scales start on Keep tempo, speed exercises on Speed up | One default for all | None worth noting | cheap |
| Screens: the colours follow the device's light or dark setting, with a switch | Light only | Two themes to keep tidy | cheap |
| App: can be added to the home screen and opens without a connection | Website only | One extra build plugin | cheap |

## Your decisions

- 4-string bass first, no backend, free hosting. It must work very well on phone and tablet and look good on laptops.
- Svelte, with our own player and fretboard. alphaTab only comes in later if Guitar Pro files are needed.
- The fretboard is the main view: one solid dot with the finger number, the current string coloured, no flashing and no hints about the next note.
- Scales go up and down by default, in 1 octave, 2 octaves or full box. Users can switch between keeping the tempo and speeding up.
- Users can adjust patterns, but only to notes in the scale. A "?" explains each scale.

**Out of scope:** writing your own tabs (second release), songs per scale, recording, guitar, accounts and sync.

## Rollout

- Create the public GitHub repo and set Pages to deploy from GitHub Actions. This is a one-time manual step.
- Before calling it done, try sound, timing and the screen staying on with a real iPhone, a real Android phone and a tablet.

## Open

- The two-octave routes for scales other than major. The builder drafts them and you try them.
- The exact bass sound, as long as low notes are audible on a phone speaker.
- The wording of the scale descriptions.

<details>
<summary>Builder notes</summary>

### Current state

Empty folder, not yet a git repo. No project conventions catalog; the personal one only covers Kotlin. Approved mockups, throwaway code:

- `.superpowers/brainstorm/89868-1797963854/content/calm-fretboard.html`, version 2: how the fretboard looks and behaves. This wins over the other two.
- `.superpowers/brainstorm/89868-1797963854/content/fretboard-first.html`: play screen layout for phone and laptop, tempo controls. Ignore its hand band, ring, tints and sliding marker.
- `.superpowers/brainstorm/89868-1797963854/content/play-screen-v3.html`: the adjust screen and the "?" popup.

Add `.superpowers/` to `.gitignore`.

### Stack

Svelte 5, TypeScript, Vite, Vitest, `vite-plugin-pwa`. No UI library, router library or audio library. Vite `base` is `/fourfret/`. Screens are hash routes so the phone's back button works: `#/`, `#/play/<routineId>/<itemIndex>`, `#/adjust/<routineId>/<itemIndex>`, `#/edit/<routineId>`.

### Notes and exercises

- Strings are numbered 0 to 3 = E A D G, open MIDI 28, 33, 38, 43. Highest fret is a setting: 20 (default), 21, 22 or 24.
- Generated note: `{ string, fret, finger, ticks }`, with 12 ticks per quarter note so 8ths, triplets and 16ths are whole numbers. Finger 0 means open string.
- Subdivision: 8ths (default), triplets, 16ths. For `scale`, the last note of a loop is lengthened to the end of its 4/4 bar. All other kinds repeat without a gap; their loops may cross bar lines, and the click accent keeps following the bar.
- Direction: up and down (default), up, down. Up and down does not repeat the top note and ends on the starting note. If that ending already fills the bar, nothing is added.

Exercise choices:

| Kind | Settings |
|---|---|
| `scale` | root, scale, range, route, pattern, direction, subdivision, optional `fingeringId` |
| `chromatic` | finger order (default 1-2-3-4, any of the 24), starting fret (default 5), subdivision. Plays E to G, then G to E with the order reversed: 32 notes, so the top note sounds twice |
| `spider` | starting fret (default 1), subdivision. One finger per string, 8 notes. From fret 1: E1 A2 D3 G4, then G1 D2 A3 E4 |
| `openStrings` | subdivision. One bar per string, E A D G; the plucking hand alternates index and middle |
| `stringCrossing` | subdivision. Open E A D G D A, repeated |

Scales: major, natural minor, minor pentatonic, major pentatonic, blues, Dorian, Phrygian, Lydian, Mixolydian, Locrian. This is also the order in the picker.

Ranges and routes:

- **1 octave**: the box, one finger per fret, no shift. Major, as (string offset, fret offset from root, finger): (0,0,2) (0,2,4) (1,-1,1) (1,0,2) (1,2,4) (2,-1,1) (2,1,3) (2,2,4). The root sits on the E or A string, whichever gives the lowest position where every fret is 1 or higher. Dorian does not fit four frets: play the E and A strings from the root position, then move the hand back one fret for the D and G strings. In G: E3 E5 E6 A3 A5 D2 D3 D5, fingers 1 3 4 1 3 1 2 4.
- **2 octaves**: root always on the E string. Major, as (string, fret offset, finger): (0,0,1) (0,2,1) (0,4,3) (0,5,4) (1,2,1) (1,4,1) (1,6,3) (1,7,4) (2,4,1) (2,6,3) (2,7,4) (3,4,1) (3,6,1) (3,8,3) (3,9,4). Only offer roots whose top note fits the neck. An open root is allowed and gets finger 0.
- **Three per string**: an alternative 2-octave route for seven-note scales only. Computed: three notes each on E, A and D, the rest on G. Fingers per group of three, by fret distance from its first note: 0-2-4, 0-1-3 and 0-1-2 use 1-2-4; 0-2-3 uses 1-3-4. On G, each further group of three starts with the index finger.
- **Full box**: computed. All scale notes inside the 1-octave box's four frets, across all four strings, lowest to highest. For Dorian, use the four frets starting at the root. If a scale note falls in the one-fret gap between two strings, include it with a one-fret stretch. Starts on the lowest note, not the root.

A test over every authored route checks: pitches are the scale in order, start and end on the root, finger matches fret within the hand position, four frets or fewer per position (five for three per string, plus one-fret stretches in full box), and no shift larger than three frets.

Patterns are index sequences over the route's notes, so they work for any scale size: straight; thirds `i, i+2`; fourths `i, i+3`; groups of three; groups of four. Going down mirrors going up. For five- and six-note scales, label thirds and fourths "skip one" and "skip two". Arpeggio uses degrees 1 3 5 7 8 and is only offered for seven-note scales. In full box, patterns run over the box's notes and arpeggio is not offered.

### Adjust screen

- Opened from the play screen for `scale` items, except full box. Tap a note in the tab, then a spot on the fretboard. Only notes in the scale can be tapped; the root is coloured. Taps need a 44 px target, so the phone fretboard scrolls.
- A move of more than four frets from the previous note, ignoring open strings, shows the big-shift warning.
- The moved note's finger is `fret - hand position + 1` using the previous note's position, or 1 if that isn't between 1 and 4.
- Saved fingerings appear in the route picker for their scale and range, with rename and delete. The same one can be used by several items.
- Adjusting always edits the plain upward route; patterns and direction apply on top.
- Save stores a new Fingering and sets it on the item. Reset returns to the built-in route. When playing from a built-in routine, saving first makes a copy of the routine.
- If a chosen root pushes any note below fret 0 or past the last fret, that root is disabled.

### Player

- Web Audio look-ahead scheduling: a timer about every 25 ms schedules everything due in the next 100 ms or so on the `AudioContext` clock. The screen reads `currentTime` in `requestAnimationFrame` and shows the note that is sounding, corrected by `outputLatency` where available.
- Tempo changes made by the user apply from the next note; climbs apply at loop boundaries. One bar count-in before the first loop. Click accents beat 1.
- Hold pauses the climb and its loop counter. Reaching the target keeps that tempo.
- Bass sound: synthesised with enough overtones for phone speakers.
- Create or resume the `AudioContext` inside the Play tap. Ask for a screen wake lock while playing and ask again when the page becomes visible. When the page is hidden, stop.
- Check on an iPhone with the ring switch on silent. If there is no sound, try `navigator.audioSession.type = "playback"`, otherwise show a hint.

### Screens

- **Home**: built-in routines, then the user's own; export, import and settings. Export and import show a one-line note that data lives only in this browser.
- **Play**: tapping the scale name opens root, scale, range, route, pattern, direction and subdivision. "?" opens a native `<dialog>` with sound, notes, steps and use. Phone: vertical fretboard with a Show tab button. From 900 px wide: horizontal fretboard above the tab. The fretboard zooms to the frets in use plus one either side.
- While playing: grey circles for the shape, root outlined, one solid dot with the finger number, current string coloured. The dot jumps, never slides. When stopped, all finger numbers show.
- Keyboard: Space play/stop, H hold, up/down tempo by 1.
- Changes made while playing save straight into the user's own routines. For a built-in routine they are remembered as that item's last settings, without copying it. A tempo set with +/- is saved as the starting tempo; a tempo reached by climbing is not.
- **Edit routine**: rename, add, remove, reorder with up/down buttons, change minutes and settings. Editing a built-in routine makes a copy first.
- A short "stop if it hurts" note on finger exercises.

Built-in routines:

| Routine | Items (minutes) |
|---|---|
| Warm-up | open strings (1), string crossing (2), chromatic at 60 (2) |
| Learn a scale | G major 1 octave (3), 2 octaves (3), thirds 1 octave (2), arpeggio 1 octave (2) |
| Build speed | chromatic (4), chromatic 1-3-2-4 (4), G major 2 octaves (4), all climbing |
| Daily practice | string crossing (2), chromatic (3), G major 1 octave (3), 2 octaves (3), chromatic 1-4-2-3 climbing (4) |

Default tempo is 60. Default climb is +5 every 2 loops up to 100.

### Storage

- One key, `fourfret`, holding `{ version: 1, routines, fingerings, settings, lastUsed }`. Failure to save shows a message; it never fails silently.
- If stored data can't be read, keep the raw text under `fourfret-broken` and start empty with a message.
- Export downloads the same JSON. Import checks the whole file before changing anything, including that fingering notes are in their scale, then merges routines and fingerings by `id`, with the newer `updatedAt` winning. Settings are not imported.
- Deleting a fingering that routines use falls back to the built-in route.

### Test matrix

Vitest on logic only: authored routes; patterns for 5-, 6- and 7-note scales; the three directions; bar fill for each subdivision; root limits; climb, hold and target; import of valid, invalid and conflicting files; adjust rejects notes outside the scale. Manual on real devices: sound, timing, wake lock, silent switch, layout.

</details>
