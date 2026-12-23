import { buildRoute, type FretNote, type Fingering, type PlacedRoute, type Range, type RouteChoice } from './routes'
import { suggestFingers, type TabNote } from './tab'
import { noteNames, scaleById, type ScaleId } from './scales'

export type Subdivision = 'eighths' | 'triplets' | 'sixteenths' | 'gallop' | 'reverseGallop'
/** How long to stay on each note, repeating it in the rhythm. */
export type Stay = 'beat' | 'bar'
export type Direction = 'upDown' | 'up' | 'down'
export type Pattern = 'straight' | 'thirds' | 'fourths' | 'groupsOf3' | 'groupsOf4' | 'arpeggio'

export type ScaleExercise = {
  kind: 'scale'
  pattern: Pattern
  direction: Direction
  subdivision: Subdivision
  stay?: Stay
  fingeringId?: string
} & RouteChoice

export type Exercise =
  | ScaleExercise
  | { kind: 'chromatic'; order: [number, number, number, number]; startFret: number; subdivision: Subdivision; stay?: Stay }
  | { kind: 'spider'; startFret: number; subdivision: Subdivision; stay?: Stay }
  | { kind: 'openStrings'; subdivision: Subdivision }
  | { kind: 'stringCrossing'; subdivision: Subdivision }
  | { kind: 'custom'; id: string; name: string; about?: string; notes: TabNote[] }

export interface TimedNote extends FretNote {
  ticks: number
  rest?: true
}

export interface Loop {
  /** The exercise as played, after correcting settings that don't fit the neck. */
  exercise: Exercise
  shape: FretNote[]
  notes: TimedNote[]
}

export const TICKS_PER_BEAT = 12
export const TICKS_PER_BAR = 4 * TICKS_PER_BEAT
/** The lengths of the notes in one beat. */
const BEATS: Record<Subdivision, number[]> = {
  eighths: [6, 6],
  triplets: [4, 4, 4],
  sixteenths: [3, 3, 3, 3],
  gallop: [6, 3, 3],
  reverseGallop: [3, 3, 6],
}
export const isUneven = (subdivision: Subdivision): boolean => new Set(BEATS[subdivision]).size > 1

const sumTicks = (notes: { ticks: number }[]): number => notes.reduce((sum, n) => sum + n.ticks, 0)
/** How far a length falls short of a whole number of these. */
const short = (ticks: number, of: number): number => (of - (ticks % of)) % of

/** Gives the notes their lengths, playing each one as often as fits in its stay. */
function inRhythm(notes: FretNote[], subdivision: Subdivision, stay?: Stay): TimedNote[] {
  const beat = BEATS[subdivision]
  const times = stay ? beat.length * (stay === 'bar' ? 4 : 1) : 1
  return notes.flatMap(n => Array<FretNote>(times).fill(n)).map((n, i) => ({ ...n, ticks: beat[i % beat.length] }))
}

const GROUPS: Record<Exclude<Pattern, 'arpeggio'>, number[]> = {
  straight: [0],
  thirds: [0, 2],
  fourths: [0, 3],
  groupsOf3: [0, 1, 2],
  groupsOf4: [0, 1, 2, 3],
}

export function availablePatterns(scale: ScaleId, range: Range): { id: Pattern; label: string }[] {
  const sevenNotes = scaleById(scale).intervals.length === 7
  const patterns: { id: Pattern; label: string }[] = [
    { id: 'straight', label: 'Straight' },
    { id: 'thirds', label: sevenNotes ? 'Thirds' : 'Skip one' },
    { id: 'fourths', label: sevenNotes ? 'Fourths' : 'Skip two' },
    { id: 'groupsOf3', label: 'Groups of three' },
    { id: 'groupsOf4', label: 'Groups of four' },
  ]
  if (range !== 'fullBox') patterns.push({ id: 'arpeggio', label: 'Arpeggio' })
  return patterns
}

/** Where the chord on the root sits in the scale: 1 3 5 7, or 1 3 5 when the scale has gaps. */
function chordDegrees(scale: ScaleId): number[] {
  const { intervals } = scaleById(scale)
  if (intervals.length === 7) return [0, 2, 4, 6]
  return [0, intervals.findIndex(i => i === 3 || i === 4), intervals.indexOf(7)]
}

function climbing(pattern: Pattern, length: number, scale: ScaleId): number[] {
  const indices = Array.from({ length }, (_, i) => i)
  if (pattern === 'arpeggio') {
    const chord = chordDegrees(scale)
    const octave = scaleById(scale).intervals.length
    return indices.filter(i => i === length - 1 || chord.includes(i % octave))
  }
  const group = GROUPS[pattern]
  return indices.slice(0, length - group.at(-1)!).flatMap(i => group.map(step => i + step))
}

function sequence(pattern: Pattern, direction: Direction, length: number, scale: ScaleId): number[] {
  const up = climbing(pattern, length, scale)
  const down = up.toReversed()
  return direction === 'up' ? up : direction === 'down' ? down : [...up, ...down.slice(1)]
}

/** Where a scale exercise sits on the neck, before its pattern and direction are applied. */
export function placeScale(
  exercise: ScaleExercise,
  maxFret: number,
  fingerings: Fingering[],
): { exercise: ScaleExercise; placed: PlacedRoute } {
  const { fingeringId, ...plain } = exercise
  const fingering = fingerings.find(
    f => f.id === fingeringId && f.scale === exercise.scale && f.range === exercise.range,
  )
  const attempts = [
    ...(fingering ? [{ exercise, fingering }] : []),
    { exercise: plain, fingering: undefined },
    { exercise: { ...plain, route: 'standard' as const }, fingering: undefined },
  ]
  for (const attempt of attempts) {
    const place = (root: number) => buildRoute({ ...attempt.exercise, root }, maxFret, attempt.fingering)
    const wanted = place(exercise.root)
    if (wanted) return { exercise: attempt.exercise, placed: wanted }
    const lowest = Array.from({ length: 12 }, (_, root) => ({ root, placed: place(root) }))
      .filter((r): r is { root: number; placed: PlacedRoute } => r.placed !== null)
      .sort((a, b) => a.placed.rootFret - b.placed.rootFret)[0]
    if (lowest) return { exercise: { ...attempt.exercise, root: lowest.root }, placed: lowest.placed }
  }
  throw new Error(`No route fits ${maxFret} frets`)
}

const patternFor = ({ scale, range, pattern }: ScaleExercise): Pattern =>
  availablePatterns(scale, range).some(p => p.id === pattern) ? pattern : 'straight'

/** Applies a change and corrects the settings that no longer go with it. */
export function changeScale(
  exercise: ScaleExercise,
  change: Partial<ScaleExercise>,
  maxFret: number,
  fingerings: Fingering[],
): ScaleExercise {
  const { exercise: next } = placeScale({ ...exercise, ...change }, maxFret, fingerings)
  return { ...next, pattern: patternFor(next) }
}

function scaleLoop(wanted: ScaleExercise, maxFret: number, fingerings: Fingering[]): Loop {
  const { exercise, placed } = placeScale(wanted, maxFret, fingerings)
  const pattern = patternFor(exercise)
  const { subdivision, stay } = exercise
  const count = placed.notes.length
  const order = sequence(pattern, exercise.direction, count, exercise.scale)
  const played = order.length ? order : sequence('straight', exercise.direction, count, exercise.scale)
  const inOrder = played.map(i => placed.notes[i])
  // The next loop plays the first note again, so one alone in a new bar would only be a long wait.
  const withoutLast = inRhythm(inOrder.slice(0, -1), subdivision, stay)
  if (exercise.direction === 'upDown' && withoutLast.length && sumTicks(withoutLast) % TICKS_PER_BAR === 0) inOrder.pop()
  if (stay === 'beat') while (inOrder.length % 4) inOrder.push(inOrder.at(-1)!)
  const notes = inRhythm(inOrder, subdivision, stay)
  notes.at(-1)!.ticks += short(sumTicks(notes), TICKS_PER_BAR)
  return { exercise: { ...exercise, pattern }, shape: placed.notes, notes }
}

export const loopSeconds = ({ notes }: Loop, bpm: number): number =>
  (sumTicks(notes) / TICKS_PER_BEAT) * (60 / bpm)

function customLoop(exercise: Extract<Exercise, { kind: 'custom' }>): Loop {
  const fingered = suggestFingers(exercise.notes.filter(n => !n.rest))
  const spots = new Map(fingered.map(n => [`${n.string}/${n.fret}`, { string: n.string, fret: n.fret, finger: n.finger }]))
  const notes = exercise.notes.map((n): TimedNote => (n.rest ? { ...n, finger: 0 } : fingered.shift()!))
  const missing = short(sumTicks(notes), TICKS_PER_BAR)
  if (missing) notes.push({ string: 0, fret: 0, finger: 0, ticks: missing, rest: true })
  return { exercise, shape: [...spots.values()], notes }
}

export function buildLoop(exercise: Exercise, maxFret: number, fingerings: Fingering[]): Loop {
  if (exercise.kind === 'scale') return scaleLoop(exercise, maxFret, fingerings)
  if (exercise.kind === 'custom') return customLoop(exercise)

  const { subdivision } = exercise
  const strings = [0, 1, 2, 3]
  const open = strings.map(string => ({ string, fret: 0, finger: 0 }))
  function timed(played: FretNote[], stay?: Stay): TimedNote[] {
    const notes = inRhythm(played, subdivision, stay)
    // An uneven rhythm only feels right when every loop starts on the beat.
    if (isUneven(subdivision)) notes.at(-1)!.ticks += short(sumTicks(notes), TICKS_PER_BEAT)
    return notes
  }

  if (exercise.kind === 'openStrings') return { exercise, shape: open, notes: timed(open, 'bar') }
  if (exercise.kind === 'stringCrossing') {
    return { exercise, shape: open, notes: timed([0, 1, 2, 3, 3, 2, 1, 0].map(s => open[s])) }
  }

  const startFret = Math.min(exercise.startFret, maxFret - 3)
  const note = (string: number, finger: number) => ({ string, fret: startFret + finger - 1, finger })
  const shape = strings.flatMap(string => [1, 2, 3, 4].map(finger => note(string, finger)))
  if (exercise.kind === 'spider') {
    const notes = [...strings.map(s => note(s, s + 1)), ...strings.map(s => note(3 - s, s + 1))]
    return { exercise: { ...exercise, startFret }, shape: notes, notes: timed(notes, exercise.stay) }
  }
  const up = strings.flatMap(string => exercise.order.map(finger => note(string, finger)))
  return { exercise: { ...exercise, startFret }, shape, notes: timed([...up, ...up.toReversed()], exercise.stay) }
}

const RANGE_TITLE: Record<Range, string> = { oneOctave: '', twoOctaves: ', 2 octaves', fullBox: ', full box' }
const RANGE_ABOUT: Record<Range, string> = {
  oneOctave: 'One octave', twoOctaves: 'Two octaves', fullBox: 'Every scale note in one position',
}
const DIRECTION_ABOUT: Record<Direction, string> = { upDown: ' up and back', up: ', going up', down: ', going down' }
const PATTERN_TITLE: Record<Pattern, [sevenNotes: string, fewerNotes: string]> = {
  straight: ['', ''],
  thirds: [' in thirds', ' skipping one'],
  fourths: [' in fourths', ' skipping two'],
  groupsOf3: [' in groups of three', ' in groups of three'],
  groupsOf4: [' in groups of four', ' in groups of four'],
  arpeggio: [' arpeggio', ' arpeggio'],
}
const PATTERN_ABOUT: Record<Pattern, string> = {
  straight: '',
  thirds: ', skipping every other note',
  fourths: ', skipping two notes at a time',
  groupsOf3: ', three notes at a time',
  groupsOf4: ', four notes at a time',
  arpeggio: ', only the notes of the chord',
}

const RHYTHM_TITLE: Partial<Record<Subdivision, string>> = {
  triplets: ', triplets', sixteenths: ', 16ths', gallop: ', gallop', reverseGallop: ', reverse gallop',
}
const STAY_TITLE: Record<Stay, string> = { beat: ', one beat each', bar: ', one bar each' }
const STAY_ABOUT: Record<Stay, string> = { beat: ', one beat on each note.', bar: ', one bar on each note.' }

/** A short name, and one sentence on what to do. */
export function exerciseTitle(exercise: Exercise): { title: string; about: string } {
  const { title, about } = plainTitle(exercise)
  if (exercise.kind === 'custom') return { title, about }
  const stay = 'stay' in exercise && exercise.stay
  return {
    title: title + (RHYTHM_TITLE[exercise.subdivision] ?? '') + (stay ? STAY_TITLE[stay] : ''),
    about: stay ? about.replace(/\.$/, STAY_ABOUT[stay]) : about,
  }
}

function plainTitle(exercise: Exercise): { title: string; about: string } {
  switch (exercise.kind) {
    case 'scale': {
      const { root, scale, range, direction, pattern } = exercise
      const { label, intervals } = scaleById(scale)
      const suffix = PATTERN_TITLE[pattern][intervals.length === 7 ? 0 : 1]
      const comma = range === 'fullBox' && direction === 'upDown' ? ',' : ''
      return {
        title: `${noteNames(root, scale)[0]} ${label}${suffix}${RANGE_TITLE[range]}`,
        about: `${RANGE_ABOUT[range]}${comma}${DIRECTION_ABOUT[direction]}${PATTERN_ABOUT[pattern]}.`,
      }
    }
    case 'chromatic':
      return {
        title: `Finger drill ${exercise.order.join('-')}`,
        about: `One finger per fret on every string, frets ${exercise.startFret} to ${exercise.startFret + 3}.`,
      }
    case 'custom':
      return { title: exercise.name, about: exercise.about ?? 'Your own exercise.' }
    case 'spider':
      return {
        title: 'Spider',
        about: `Each finger on a different string, frets ${exercise.startFret} to ${exercise.startFret + 3}.`,
      }
    case 'openStrings':
      return { title: 'Open strings', about: 'Alternate two plucking fingers, all notes equally loud.' }
    case 'stringCrossing':
      return { title: 'String crossing', about: 'Alternate fingers going up, then drag one finger back down.' }
  }
}
