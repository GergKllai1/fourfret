# Four apps, Find the note and clearer settings

## Summary

Fourfret opens on a start page with four apps, one of them new: Find the note. Settings for a whole routine
move to the routine's page, phones get slightly smaller text and buttons, and the zigzag can start on any fret.

Mock-ups: <https://claude.ai/artifact/4H3Pp9Ce2MQP99GU93RiBe> (private to Gergo). Layout A was chosen.

## Overview

**Settings** (`Home`, `Play`, `ExerciseSettings`). In a ready-made routine, key and scale are changed only on the
routine's page, and so is the rhythm of Speed. Speed shows its Key row again, above Rhythm. The settings of an
exercise no longer offer these and link to the routine's page instead. In your own routines every exercise keeps
all its settings.

**Sizes** (`app.css` and the screens). Below 900 px wide, text and controls get slightly smaller.

**Zigzag** (`exercises.ts`, `builtins.ts`, `Fretboard`). Becomes an exercise with a starting fret, like the spider.
Each string starts open, then goes 2-1-3-2-4-3-2 with the first finger on the starting fret. It starts at fret 5.

**Find the note** (new screen, `#/find`). Names a note. You tap every place you know it on the neck, from the open
strings up to fret 12. A right tap shows the note, a wrong one says which note it was. "Show the rest" reveals the
ones you missed, then "Next note". A counter shows how many you have, such as 2 of 4. The neck stands upright on
phones and lies down on wide screens.

**Start page** (`Home` at `#/`). Four tiles with a picture, in this order: Practice, Metronome, Find the note,
Guess the chords. Two columns on phones, one row on wide screens. Below them, one button plays the last routine
again. A new app is one more tile.

**Practice page** (new, `#/practice`). The list of routines and "New routine", as on today's start page. On wide
screens the list stays beside the open routine. Links to routines keep working.

## Data model

Saved in the browser. Existing data and exports stay valid.

| Field | Type | Notes |
|---|---|---|
| `AppData.lastRoutine` | text, optional | Id of the routine played last. Missing or deleted: the button offers Warm-up. |
| `Exercise` of kind `zigzag` | `startFret` 1 to 24, `subdivision`, optional `stay` | Same fields as `spider`. |

### Examples

| Zigzag starts at | Frets on each string |
|---|---|
| 5 (default) | 0 6 5 7 6 8 7 6 |
| 1 (as today) | 0 2 1 3 2 4 3 2 |

## Check these

| Decision | Instead of | Trade-off accepted | Undo |
|---|---|---|---|
| Zigzag: copies already in your own routines stay at frets 1 to 4 | Converting them | Remove and add it again to pick a fret | rework |
| Settings: one key per routine | One key for the whole app | Scales and Speed can be in different keys | rework |
| Settings: tempo can still be changed on the play screen, for that exercise only | Only on the routine's page | Exercises in a routine can differ in tempo | cheap |
| Find the note: starts with 7 frets on screens under 640 px high, otherwise 12 | Always 12 | Small phones see less of the neck until you switch | cheap |
| Find the note: natural notes only, until you turn on ♯ | All twelve from the start | Sharps are easy to overlook | cheap |
| Find the note: tapping plays the note you tapped | Silent | The bass sound has to load first | cheap |
| Find the note: goes on for as long as you like, nothing is saved | Rounds with a score | No progress to look back on | cheap |
| Start page: the button starts the last routine from its first exercise | Opening its page | One tap less, but no look at the settings first | cheap |
| Start page: the introduction shrinks to one line | Keeping both paragraphs | Less explanation for a first visit | cheap |
| Sizes: buttons are 40 px high on phones | 44 px, Apple's guideline | Slightly smaller targets, for a larger fretboard | cheap |

## Your decisions

- Start page A, in the order Practice, Metronome, Find the note, Guess the chords.
- Find the note uses all strings, with 12 frets unless that is cramped, and finding more places is better.
- The settings rule and the smaller sizes from the mock-ups.
- Zigzag always starts on the open string, with a starting fret you can choose, 5 by default.
- Out of scope: other changes to Guess the chords and the Metronome.

## Open

- The pictures on the tiles and the exact spacing.
- How the neck shows the gap between open strings and a higher starting fret.

## Builder notes

<details>
<summary>Current state, edge rules, tests and files</summary>

**Order of work**, one pull request each: settings, sizes, zigzag, Find the note, start and practice pages.

**Settings**
- `Play.setExercise` calls `store.setKey` and `store.setRhythm` after every change to an exercise. Remove both calls.
- `Home` hides the key when `readyMade(id).rhythms` is set. Show both rows.
- `ExerciseSettings`: hide Scale and Root when `store.isBuiltin(routineId)`, and Rhythm when `readyMade(routineId)?.rhythms`.
  Warm-up, Key and Scales have no shared rhythm row, so their exercises keep Rhythm.
- `store.choices` already gives newly added exercises the shared key.

**Sizes**, below 900 px, from today's values: root text 17 to 16, `h1` 30 to 26, `h2` 22 to 20, controls 44 to 40,
`.primary.big` and play actions 58 to 50, `.round` 52 to 46, tempo number 44 to 38. Keep the existing rules for short
and narrow phones working. Inputs stay at 16 px or more, since iPhones zoom in on smaller ones.

**Zigzag**
- Fingers: open string 0, then 2-1-3-2-4-3-2. String order E A D G G D A E. Clamp the starting fret to `maxFret - 3`.
- Keep the suggestion id `zigzag`, so saved warm-ups still hold it. Keep its title and description, with the frets named.
- Add the kind to `isExercise`, the starting fret field, `NEW_EXERCISES`, `KINDS` in `EditRoutine` (label and the
  starting fret condition) and the "Stop if anything hurts" check in `Play`.
- `Fretboard` gives open strings no room when the lowest fret shown is above 1: `lead` is 0 there, so they are drawn on
  the edge. Reserve the room whenever the shape has an open string, in the mini picture too.

**Find the note**
- Logic in `src/lib/find/`, without the screen, so it can be tested: pick a note (never the same twice in a row), the
  places of a note, tap, show the rest, next.
- Sharps are named both ways, C♯ / D♭. The choices are remembered until the app is closed, as in `Ear`.
- After "Show the rest", taps do nothing until the next note. Finding the last place ends the note by itself.
- `Fretboard` has a tappable mode that only lies down, at 48 px a fret over the whole neck. Extend it to stand upright
  and fill its box, up to a given fret, with marks for right, wrong and missed. `Adjust` and `WriteExercise` keep theirs.
- Marks differ by more than colour. Every place is a labelled button ("A string, fret 3") that works from the keyboard;
  the label must not give away the note before it is tapped. Results are announced.
- The player gets a way to sound one bass note.

**Start and practice pages**
- `router`: add `find` and `practice`. Unknown routes still go to the start page.
- Back from a routine goes to Practice, also after deleting one.
- `lastRoutine` is set when playing starts, validated as optional text on load, and follows `mergeImport` like the settings.
- Update the README and the description in `index.html`.

**Tests**: zigzag notes at frets 1 and 5 and clamped near the end of the neck; saved data with the new kind and
`lastRoutine`, and without them; changing an exercise in Speed leaves the others' key and rhythm alone; the Find the
note logic, with 7 and 12 frets; the new routes. Check the screens at 320 × 568, 390 × 760 and 1280 wide.

</details>
