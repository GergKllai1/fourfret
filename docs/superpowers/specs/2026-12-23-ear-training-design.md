# Ear training: guess the chords

## Summary

A second section next to the bass routines. A guitar loops a few chords, you work out the key and the chords with your own bass, and the app checks your answers while the loop keeps playing.

## Overview

**Main page.** The routines sit under a heading "Practice". Below them, "Ear training" has one tile, "Guess the chords". It opens its own page at `#/ear`.

**Guess the chords.** One page with the style, the level, the loop and the answers:

```
Guess the chords           2 of 5
Style [Mix ▾]   Level [Easy ▾]

      [▶ Play]   70 BPM

Key: G major
[ G ] [ ? ] [ Em ] [ ? ]
        ▲ playing now

Pick: G  Am  Bm  C  D  Em

[ Check ]        [ Show answer ]
```

- Each chord gets one strum and rings for a bar. The chord playing now is marked.
- Picking a chord fills the selected slot and moves on to the next empty one.
- **Check** works once every slot is filled. Right answers lock, wrong ones can be changed and checked again. **Show answer** fills in the rest. After either, **Next** brings a new loop.
- A round is five loops, each in a random key. The end shows how many were right on the first check, and offers another round.
- **Easy** shows the key and six chords to pick from. **Hard** hides the key, adds a slot for the home chord, and lets you pick any of the 12 roots.

**Loops.** A fixed list of eight per style, stored as steps from the home note so each can be played in all 12 keys. "Mix" draws from the four styles. "Surprise me" makes up a four-chord loop instead.

| Style | Loops, shown in one key | Sound | You name |
|---|---|---|---|
| Pop | G D Em C · G Em C D · G C G D · G C Em D · G Em D C · Em C G D · Am D G C · C D Bm Em | Clean | Root and major/minor |
| Rock | A G D A · A D E D · A E D A · A D A E · A C D A · A G D E · A G F G · A F G A | Distorted | Root |
| Blues | A7 D7 A7 E7 · A7 D7 E7 D7 · A7 A7 D7 E7 · A7 E7 D7 A7 · the 12 bars · Am Dm Am E7 · Am G F E7 · Am F E7 Am | Clean | Root and major/minor/7 |
| Metal | E C D E · E D C D · E F E D · E G D C · E D C B · E G F E · E F G F · E C G D | Distorted | Root |
| Surprise me | Four of the six common chords of a random major or minor key | Clean | Root and major/minor |

**Guitar sound.** Clean chords are built in the browser from ten recorded single notes, the way the bass works today. Distorted chords are finished recordings of power chords, so the phone doesn't simulate an amp.

## Data model

Nothing is saved, so stored data and exports don't change.

## Check these

| Decision | Instead of | Trade-off accepted | Undo |
|---|---|---|---|
| Sound: the guitar is downloaded with the app, about 750 KB, so it works offline | Downloading it when you first open ear training | The app's download roughly doubles, also for people who only use the routines | rework |
| Key: on Hard you name the home chord ("Em"), which is also the key | Separate menus for the note and major/minor | A blues in A is answered as "A7", not "A blues" | rework |
| Key: loops that can be heard two ways accept both answers | One official answer | You may be marked right for the less common reading | cheap |
| Surprise me: always starts on the home chord and only uses that key's six chords | Any chords in any order | On Hard, the first chord gives the key away once you know this | cheap |
| Surprise me: not part of Mix | Mixing it in | You choose it yourself when you want it | cheap |
| Easy: six chords, all from the loop's key and style | Every chord | You can partly answer by ruling chords out | cheap |
| Tempo: starts at 70 BPM, and can be changed | 60, as in the first sketch | Slightly less time per chord. At 60 the distorted chords would end before the bar does | cheap |
| Round: a loop counts when it is right on the first check | Counting tries or time | Slow but careful and fast score the same | cheap |
| Progress: scores, style and level are forgotten when the app closes | Saving them | You choose your style and level again each time | cheap |
| Names: "Practice" and "Ear training" | A new name for the playing section | "Practice" is plain | cheap |

## Your decisions

- Guess the key and the chords of a guitar loop, with your own bass in hand. No "find the note on the neck" quiz.
- One strum per chord.
- Clean sound C1 and distorted sound D7.
- Pop, rock, blues and metal with about eight real loops each, plus "Surprise me".
- Out of scope: single-note quizzes, strumming patterns, saved scores, writing your own loops.

## Rollout

The Les Paul recordings need a visible credit (CC BY 4.0). It goes in Settings and the README before the sound is live.

## Open

- The exact look of the slots and buttons, within the app's current style.
- How the player takes a guitar next to the bass without a second player.

<details>
<summary>Builder notes</summary>

**Current state**
- `player.svelte.ts` handles the audio context, count-in, wake lock, stop on hide and the marked position. `play()` calls `playBass` for `loop.notes[event.index]`. `Sequencer` only needs `ticks` per note: one chord is 48 ticks, `loops: null` and `climb: null`.
- `bass.ts` has `soundStart`, `closest` and the pitch shift; reuse them for the guitar.
- `Screen`, `href` and `parseHash` in `router.svelte.ts` get `{ name: 'ear' }` → `#/ear`. The tile sits in the `.picker` column of `Home.svelte`, which phones hide on a routine's page.
- The Volume slider "Bass" also sets the guitar, so its label becomes "Notes".

**Loops**
- A loop is a list of chords `{ step, type }`, where `step` is semitones from the home note and `type` is `major`, `minor`, `7` or `power`. It also has the home chord and, where it applies, a second accepted home chord.
- Two homes accepted: pop Em C G D (G or Em) and C D Bm Em (G or Em); rock A G D A (A or D); metal E G D C and E C G D (E or G).
- Home chord when the loop doesn't start on it: pop Em C G D, Am D G C and C D Bm Em are in G. Easy shows G major for all three.
- The 12 bars: A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7, shown in rows of four.
- Easy choices: pop and Surprise me, the six major and minor chords of the key; rock A C D E F G; blues A7 B7 C7 D7 E7 G7 or Am C Dm E7 F G; metal E F G B C D. Every loop's chords must be among them.
- Easy shows "Key: A major" or "Key: A minor"; a blues in 7 chords shows "Key: A blues"; rock and metal show "Home note: A".
- Surprise me: four chords, the first is home, no chord twice in a row, 125 loops per key. The relative key's home chord is also accepted when that chord is in the loop.
- The next loop is never the same as the one before.

**Names**
- Compare answers by pitch class and type, never by name.
- Spell chords with `noteNames(root, scale)`: `major` for major keys, `minor` for minor keys, rock and blues, `phrygian` for metal. Every Easy choice is a step of that scale. Hard's buttons use the `CHROMATIC` sharps.

**Voicing**
- The root is always the lowest note, between E2 (40) and D#3 (51).
- E to G#: steps 0 7 12 16 19 24; A to D#: 0 7 12 16 19. Minor: 15 instead of 16. 7: 10 instead of 12.
- Strum: 22 ms between strings. Fade out at the end of the bar.

**Sound files**, in `src/assets/guitar/`, mono clean and stereo distorted mp3, already covered by the `mp3` pattern of the service worker
- Clean: E2 A2 C3 D3 E3 G3 B3 C#4 E4 G4 from FreePats `electric-guitar-FSBS-clean` (CC0), trimmed to about 5 s, levelled, tuned to pitch (small cents corrections, as in the listening test).
- Distorted: power chords (0 7 12) on F2, G2, A2, B2, C#3 and D#3, 3.5 s, so a chord is shifted by at most a semitone, and only down, which keeps it as long as its bar at 70 BPM. Settings of D7: gain 6, bright speaker, Les Paul left and Fender right.
- Les Paul: Guitar-TECHS (Pedroza et al., ICASSP 2025), CC BY 4.0, https://zenodo.org/records/14963133, cut by Matt Hartman for RiffSmith (https://github.com/hartmamt/riffsmith). Fender: FreePats `FSBS-direct` (CC0).
- Credit text: names the makers, links the licence, and says the recordings were changed.

**Failure:** if the guitar can't be loaded or sound is refused, the page shows the same message as the Play screen and Play tries again.

**Accessibility:** slots and choices are buttons; results are announced through `aria-live` and never shown by colour alone.

**Tests**
- Every loop's chords are in its Easy choices; steps are 0 to 11; eight loops per style.
- Every loop in all 12 keys gives notes between 40 and 70, with the root lowest.
- Surprise me: starts on home, no repeats next to each other, only chords of the key.
- Checking: right answers, enharmonic names, both homes, roots only for rock and metal, 7 against major in blues.
- Round: first-check counting, Show answer doesn't count, ends after five.
- Router: `#/ear`. Player: plays guitar chords, and the bass still works.

</details>
