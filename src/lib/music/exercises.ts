import { buildRoute, type FretNote, type PlacedRoute, type Range, type RouteChoice } from './routes'
import { noteNames, scaleById, type ScaleId } from './scales'

export type Subdivision = 'quarters' | 'eighths' | 'triplets' | 'sixteenths' | 'gallop'
/** How long to stay on each note, repeating it in the rhythm. */
export type Stay = 'beat' | 'bar'
export type Direction = 'upDown' | 'up'
export type Pattern = 'straight' | 'thirds' | 'fourths' | 'groupsOf3' | 'groupsOf4' | 'arpeggio'

export type ScaleExercise = {
  kind: 'scale'
  pattern: Pattern
  direction: Direction
  subdivision: Subdivision
  stay?: Stay
  /** Unused. Earlier versions can't read a saved exercise without it. */
  route: 'standard'
} & RouteChoice

export type Exercise =
  | ScaleExercise
  | { kind: 'chromatic'; order: [number, number, number, number]; startFret: number; subdivision: Subdivision; stay?: Stay }
  | { kind: 'spider'; startFret: number; subdivision: Subdivision; stay?: Stay }
  | { kind: 'zigzag'; startFret: number; subdivision: Subdivision; stay?: Stay }
  | { kind: 'openStrings'; subdivision: Subdivision }
  | { kind: 'stringCrossing'; subdivision: Subdivision; stay?: Stay }
  | { kind: 'custom'; name: string; about: string; notes: TimedNote[] }

export interface TimedNote extends FretNote {
  ticks: number
}

export interface Loop {
  /** The exercise as played, in another key when its own doesn't fit the neck. */
  exercise: Exercise
  shape: FretNote[]
  notes: TimedNote[]
}

export const TICKS_PER_BEAT = 12
export const TICKS_PER_BAR = 4 * TICKS_PER_BEAT

interface Rhythm {
  label: string
  /** The lengths of the notes in one beat. */
  beat: number[]
  /** Added to the exercise's title. */
  title: string
}
export const RHYTHMS: Record<Subdivision, Rhythm> = {
  quarters: { label: '4th notes', beat: [12], title: ', 4th notes' },
  eighths: { label: '8th notes', beat: [6, 6], title: '' },
  triplets: { label: 'Triplets', beat: [4, 4, 4], title: ', triplets' },
  sixteenths: { label: '16th notes', beat: [3, 3, 3, 3], title: ', 16ths' },
  gallop: { label: 'Gallop', beat: [6, 3, 3], title: ', gallop' },
}

const sumTicks = (notes: { ticks: number }[]): number => notes.reduce((sum, n) => sum + n.ticks, 0)
/** How far a length falls short of a whole number of these. */
const short = (ticks: number, of: number): number => (of - (ticks % of)) % of

/** Gives the notes their lengths, playing each one as often as fits in its stay. */
function inRhythm(notes: FretNote[], subdivision: Subdivision, stay?: Stay): TimedNote[] {
  const { beat } = RHYTHMS[subdivision]
  const times = stay ? beat.length * (stay === 'bar' ? 4 : 1) : 1
  return notes.flatMap(n => Array<FretNote>(times).fill(n)).map((n, i) => ({ ...n, ticks: beat[i % beat.length] }))
}

interface PatternInfo {
  /** Added to the exercise's title. */
  title: string
  about: string
  /** Steps in the scale played from every note. The arpeggio picks notes by chord instead. */
  group?: number[]
  /** For scales without seven notes, where a third isn't a third. */
  gapped?: string
}
const PATTERNS: Record<Pattern, PatternInfo> = {
  straight: { title: '', about: '', group: [0] },
  thirds: {
    title: ' in thirds', about: ', skipping every other note', group: [0, 2],
    gapped: ' skipping one',
  },
  fourths: {
    title: ' in fourths', about: ', skipping two notes at a time', group: [0, 3],
    gapped: ' skipping two',
  },
  groupsOf3: { title: ' in groups of three', about: ', three notes at a time', group: [0, 1, 2] },
  groupsOf4: { title: ' in groups of four', about: ', four notes at a time', group: [0, 1, 2, 3] },
  arpeggio: { title: ' arpeggio', about: ', only the notes of the chord' },
}
const hasSevenNotes = (scale: ScaleId): boolean => scaleById(scale).intervals.length === 7
const patternTitle = (pattern: Pattern, scale: ScaleId): string =>
  (!hasSevenNotes(scale) && PATTERNS[pattern].gapped) || PATTERNS[pattern].title

/** Where the chord on the root sits in the scale: 1 3 5 7, or 1 3 5 when the scale has gaps. */
function chordDegrees(scale: ScaleId): number[] {
  if (hasSevenNotes(scale)) return [0, 2, 4, 6]
  const { intervals } = scaleById(scale)
  return [0, intervals.findIndex(i => i === 3 || i === 4), intervals.indexOf(7)]
}

function climbing(pattern: Pattern, length: number, scale: ScaleId): number[] {
  const indices = Array.from({ length }, (_, i) => i)
  const { group } = PATTERNS[pattern]
  if (!group) {
    const chord = chordDegrees(scale)
    const octave = scaleById(scale).intervals.length
    return indices.filter(i => i === length - 1 || chord.includes(i % octave))
  }
  return indices.slice(0, length - group.at(-1)!).flatMap(i => group.map(step => i + step))
}

function sequence(pattern: Pattern, direction: Direction, length: number, scale: ScaleId): number[] {
  const up = climbing(pattern, length, scale)
  return direction === 'up' ? up : [...up, ...up.toReversed()]
}

/** Puts a scale on the neck, in the lowest key that fits when its own doesn't. */
function placeScale(exercise: ScaleExercise, maxFret: number): { exercise: ScaleExercise; placed: PlacedRoute } {
  const placed = buildRoute(exercise, maxFret)
  if (placed) return { exercise, placed }
  return Array.from({ length: 12 }, (_, root) => ({ ...exercise, root }))
    .flatMap(other => {
      const placed = buildRoute(other, maxFret)
      return placed ? [{ exercise: other, placed }] : []
    })
    .sort((a, b) => a.placed.rootFret - b.placed.rootFret)[0]
}

function scaleLoop(wanted: ScaleExercise, maxFret: number): Loop {
  const { exercise, placed } = placeScale(wanted, maxFret)
  const { pattern, direction, subdivision, stay } = exercise
  let inOrder = sequence(pattern, direction, placed.notes.length, exercise.scale).map(i => placed.notes[i])
  // With the top note played once, some loops come back to their first note right on a new bar. They start over there.
  const topOnce = inOrder.toSpliced(inOrder.length / 2, 1).slice(0, -1)
  const comesRound = topOnce.length > 0 && sumTicks(inRhythm(topOnce, subdivision, stay)) % TICKS_PER_BAR === 0
  if (direction === 'upDown' && comesRound) inOrder = topOnce
  if (stay === 'beat') while (inOrder.length % 4) inOrder.push(inOrder.at(-1)!)
  const notes = inRhythm(inOrder, subdivision, stay)
  notes.at(-1)!.ticks += short(sumTicks(notes), TICKS_PER_BAR)
  return { exercise, shape: placed.notes, notes }
}

export const loopSeconds = ({ notes }: Loop, bpm: number): number =>
  (sumTicks(notes) / TICKS_PER_BEAT) * (60 / bpm)

function customLoop(exercise: Extract<Exercise, { kind: 'custom' }>): Loop {
  const { notes } = exercise
  return { exercise, shape: [...new Map(notes.map(n => [`${n.string}/${n.fret}`, n])).values()], notes }
}

/** The fingers on one string, 0 being the open string. */
const ZIGZAG = [0, 2, 1, 3, 2, 4, 3, 2]

export function buildLoop(exercise: Exercise, maxFret: number): Loop {
  if (exercise.kind === 'scale') return scaleLoop(exercise, maxFret)
  if (exercise.kind === 'custom') return customLoop(exercise)

  const { subdivision } = exercise
  const strings = [0, 1, 2, 3]
  const open = strings.map(string => ({ string, fret: 0, finger: 0 }))
  function timed(played: FretNote[], stay?: Stay): TimedNote[] {
    const notes = inRhythm(played, subdivision, stay)
    // Otherwise the next loop would start between two clicks.
    notes.at(-1)!.ticks += short(sumTicks(notes), TICKS_PER_BEAT)
    return notes
  }

  if (exercise.kind === 'openStrings') return { exercise, shape: open, notes: timed(open, 'bar') }
  if (exercise.kind === 'stringCrossing') {
    return { exercise, shape: open, notes: timed([0, 1, 2, 3, 3, 2, 1, 0].map(s => open[s]), exercise.stay) }
  }

  const { startFret } = exercise
  const note = (string: number, finger: number) => ({ string, fret: finger && startFret + finger - 1, finger })
  const shape = strings.flatMap(string => [1, 2, 3, 4].map(finger => note(string, finger)))
  if (exercise.kind === 'spider') {
    const notes = [...strings.map(s => note(s, s + 1)), ...strings.map(s => note(3 - s, s + 1))]
    return { exercise, shape: notes, notes: timed(notes, exercise.stay) }
  }
  if (exercise.kind === 'zigzag') {
    const spots = strings.flatMap(string => [0, 1, 2, 3, 4].map(finger => note(string, finger)))
    const played = [...strings, ...strings.toReversed()].flatMap(string => ZIGZAG.map(finger => note(string, finger)))
    return { exercise, shape: spots, notes: timed(played, exercise.stay) }
  }
  const up = strings.flatMap(string => exercise.order.map(finger => note(string, finger)))
  return { exercise, shape, notes: timed([...up, ...up.toReversed()], exercise.stay) }
}

const RANGE_TITLE: Record<Range, string> = { oneOctave: '', twoOctaves: ', 2 octaves', fullBox: ', full box', wholeNeck: ', whole neck' }
const RANGE_ABOUT: Record<Range, string> = {
  oneOctave: 'One octave', twoOctaves: 'Two octaves', fullBox: 'Every scale note in one position',
  wholeNeck: 'Up one position and down the next, all the way',
}
const DIRECTION_ABOUT: Record<Direction, string> = { upDown: ' up and back', up: ', going up' }
const STAY_TITLE: Record<Stay, string> = { beat: ', one beat each', bar: ', one bar each' }
const STAY_ABOUT: Record<Stay, string> = { beat: ', one beat on each note.', bar: ', one bar on each note.' }

/** A short name, and one sentence on what to do. */
export function exerciseTitle(exercise: Exercise): { title: string; about: string } {
  const { title, about } = plainTitle(exercise)
  if (exercise.kind === 'custom') return { title, about }
  const stay = 'stay' in exercise && exercise.stay
  return {
    title: title + RHYTHMS[exercise.subdivision].title + (stay ? STAY_TITLE[stay] : ''),
    about: stay ? about.replace(/\.$/, STAY_ABOUT[stay]) : about,
  }
}

function plainTitle(exercise: Exercise): { title: string; about: string } {
  switch (exercise.kind) {
    case 'scale': {
      const { root, scale, range, direction, pattern } = exercise
      const comma = range === 'fullBox' && direction === 'upDown' ? ',' : ''
      return {
        title: `${noteNames(root, scale)[0]} ${scaleById(scale).label}${patternTitle(pattern, scale)}${RANGE_TITLE[range]}`,
        about: `${RANGE_ABOUT[range]}${comma}${DIRECTION_ABOUT[direction]}${PATTERNS[pattern].about}.`,
      }
    }
    case 'chromatic':
      return {
        title: `Finger drill ${exercise.order.join('-')}`,
        about: `One finger per fret on every string, frets ${exercise.startFret} to ${exercise.startFret + 3}.`,
      }
    case 'custom':
      return { title: exercise.name, about: exercise.about }
    case 'spider':
      return {
        title: 'Spider',
        about: `Each finger on a different string, frets ${exercise.startFret} to ${exercise.startFret + 3}.`,
      }
    case 'zigzag':
      return {
        title: 'Zigzag',
        about: `Open string, then frets ${exercise.startFret} to ${exercise.startFret + 3} with one finger each, on every string and back.`,
      }
    case 'openStrings':
      return { title: 'Open strings', about: 'Alternate two plucking fingers, all notes equally loud.' }
    case 'stringCrossing':
      return { title: 'String crossing', about: 'Alternate fingers going up, then drag one finger back down.' }
  }
}
