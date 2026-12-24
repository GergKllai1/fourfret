import { asExercise, emptyData, START_BPM, USUAL_CLIMB, type AppData, type Climb, type Item, type Routine } from './data'
import { availablePatterns, type Exercise, type Pattern, type ScaleExercise, type Subdivision } from './music/exercises'
import type { Range } from './music/routes'
import type { TabNote } from './music/tab'
import { defaultLoops } from './routines'

const scale = (settings: Partial<ScaleExercise> = {}): Exercise => ({
  kind: 'scale', root: 7, scale: 'major', range: 'oneOctave', route: 'standard',
  pattern: 'straight', direction: 'upDown', subdivision: 'eighths', ...settings,
})
const chromatic = (order: [number, number, number, number], subdivision: Subdivision = 'eighths'): Exercise => ({
  kind: 'chromatic', order, startFret: 5, subdivision,
})
const openStrings = (subdivision: Subdivision = 'eighths'): Exercise => ({ kind: 'openStrings', subdivision })
const stringCrossing: Exercise = { kind: 'stringCrossing', subdivision: 'quarters' }

/** Two notes per string up and back, once with each pair of fingers. */
const pairs = (fingers: [number, number][]): TabNote[] =>
  fingers.flatMap(pair =>
    [0, 1, 2, 3, 3, 2, 1, 0].flatMap(string => pair.map(finger => ({ string, fret: 4 + finger, finger, ticks: 6 }))),
  )

/** Open string, then frets 1 to 4 with one finger each, on every string and back. */
const zigzag: TabNote[] = [0, 1, 2, 3, 3, 2, 1, 0].flatMap(string =>
  [0, 2, 1, 3, 2, 4, 3, 2].map(fret => ({ string, fret, finger: fret, ticks: 6 })),
)

/** An exercise a ready-made routine can hold. */
export interface Suggestion {
  id: string
  /** The heading it is listed under. */
  group: string
  exercise: Exercise
  loops?: number
  /** Loops at each tempo while speeding up, when it differs from the rest of the routine. */
  everyLoops?: number
  /** Part of the routine until you choose your own. */
  standard?: boolean
}

/** Most fretting drills start at fret 5, where the stretch is smaller. */
export const WARM_UPS: Suggestion[] = [
  { id: 'open-strings', group: 'Plucking hand', exercise: openStrings(), loops: 4 },
  { id: 'string-crossing', group: 'Plucking hand', exercise: stringCrossing, loops: 10, everyLoops: 2 },
  { id: 'drill-1234', group: 'Fretting hand', exercise: chromatic([1, 2, 3, 4]), standard: true },
  { id: 'drill-1324', group: 'Fretting hand', exercise: chromatic([1, 3, 2, 4]) },
  { id: 'drill-4321', group: 'Fretting hand', exercise: chromatic([4, 3, 2, 1]) },
  {
    id: 'zigzag', group: 'Fretting hand', standard: true,
    exercise: {
      kind: 'custom', id: 'zigzag', name: 'Zigzag',
      about: 'Open string, then frets 1 to 4 with one finger each, on every string and back.',
      notes: zigzag,
    },
  },
  {
    id: 'finger-pairs', group: 'Fretting hand', loops: 3,
    exercise: {
      kind: 'custom', id: 'finger-pairs', name: 'Finger pairs',
      about: 'Two fingers at a time across the strings, all six pairs.',
      notes: pairs([[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]),
    },
  },
  {
    id: 'spider', group: 'Fretting hand', everyLoops: 4, standard: true,
    exercise: { kind: 'spider', startFret: 5, subdivision: 'eighths' },
  },
  {
    id: 'hammer-ons', group: 'Fretting hand', loops: 4,
    exercise: {
      kind: 'custom', id: 'hammer-ons', name: 'Hammer-ons',
      about: 'Pluck the first note of each pair and hammer on the second.',
      notes: pairs([[1, 2], [1, 3], [1, 4]]),
    },
  },
  { id: 'scale', group: 'Both hands', exercise: scale() },
  { id: 'arpeggio', group: 'Both hands', exercise: scale({ pattern: 'arpeggio' }) },
]

export const NEW_EXERCISES: Exercise[] = [
  scale(),
  chromatic([1, 2, 3, 4]),
  { kind: 'spider', startFret: 1, subdivision: 'eighths' },
  openStrings(),
  stringCrossing,
]

export const newItem = (id: string, exercise: Exercise, climb: Climb | null = null): Item => ({
  id, exercise: { ...exercise }, loops: defaultLoops(exercise), bpm: START_BPM, climb,
})

const KEY_STEPS: Suggestion[] = (['major', 'minor'] as const).flatMap(id =>
  (['oneOctave', 'fullBox'] as const).map(range => ({
    id: `${id}-${range}`, group: id === 'major' ? 'Major' : 'Minor', exercise: scale({ scale: id, range }), loops: 10,
    standard: range === 'oneOctave',
  })),
)

export interface Choice {
  group: string
  item: Item
  chosen: boolean
}
const RANGES: [Range, string][] = [['oneOctave', 'One octave'], ['fullBox', 'Full box'], ['twoOctaves', 'Two octaves']]
const PATTERN_ORDER: Pattern[] = ['straight', 'arpeggio', 'thirds', 'fourths', 'groupsOf3', 'groupsOf4']
/** Saved choices use these ids. The others are named after their range and pattern. */
const STEP_IDS: Record<string, string> = {
  'oneOctave-straight': 'one-octave',
  'oneOctave-arpeggio': 'chord-notes',
  'oneOctave-thirds': 'thirds',
  'fullBox-straight': 'whole-position',
  'twoOctaves-straight': 'two-octaves',
}

/** Every range with every pattern that goes with it. */
const SCALE_STEPS: Suggestion[] = RANGES.flatMap(([range, group]) =>
  PATTERN_ORDER.filter(pattern => availablePatterns('major', range).some(p => p.id === pattern)).map(pattern => {
    const id = STEP_IDS[`${range}-${pattern}`] ?? `${range}-${pattern}`
    const exercise = scale({ range, pattern })
    const loops = Math.min(10, defaultLoops(exercise))
    return { id, group, exercise, loops, standard: ['one-octave', 'thirds'].includes(id) }
  }),
)

const PLUCKING: Subdivision[] = ['sixteenths', 'gallop', 'reverseGallop', 'triplets']
const inE = (settings: Partial<ScaleExercise>) => scale({ root: 4, scale: 'minor', subdivision: 'gallop', ...settings })
const SPEED_STEPS: Suggestion[] = [
  { id: 'open-strings', group: 'Plucking hand', exercise: openStrings('gallop') },
  { id: 'string-crossing', group: 'Plucking hand', exercise: { kind: 'stringCrossing', subdivision: 'gallop', stay: 'beat' } },
  { id: 'bar-each', group: 'Both hands', exercise: inE({ stay: 'bar', direction: 'up' }), standard: true },
  { id: 'beat-each', group: 'Both hands', exercise: inE({ stay: 'beat' }), standard: true },
  { id: 'run', group: 'Both hands', exercise: inE({ range: 'twoOctaves' }) },
  { id: 'finger-drill', group: 'Both hands', exercise: chromatic([1, 2, 3, 4], 'gallop') },
]

interface ReadyMade {
  id: string
  name: string
  about: string
  /** Heading and text above its exercises. */
  heading: string
  intro: string
  suggestions: Suggestion[]
  /** How its exercises speed up from the start. Without it they keep their tempo. */
  climb?: Climb
  /** The whole routine is played in one of these. */
  rhythms?: Subdivision[]
  /** Can also hold the exercises you wrote. */
  own?: true
  /** Range and pattern tell its exercises apart, so they can't be changed. */
  fixedShape?: true
  /** So does the scale. Only the key can be changed. */
  fixedScale?: true
  /** Always reminds you to stop when it hurts. */
  strenuous?: true
}

const FAST_CLIMB: Climb = { ...USUAL_CLIMB, everyLoops: 1 }

const READY_MADE: ReadyMade[] = [
  {
    id: 'warm-up', name: 'Warm-up', about: 'Wake up your fingers, starting slowly', heading: 'Your warm-up', own: true, strenuous: true, suggestions: WARM_UPS,
    intro: 'Loosen your shoulders, arms and hands first. Every exercise starts slowly and speeds up. Stay loose, and hold the tempo when it gets tense or uneven. Stop if anything hurts. Five to ten minutes is plenty.',
    climb: FAST_CLIMB,
  },
  {
    id: 'key', name: 'Key', about: 'Major and minor in one key', heading: 'Key', fixedShape: true, fixedScale: true, suggestions: KEY_STEPS,
    intro: 'The two most common scales, from the same note. Pick a key on the Key page, a new one every day if you like. When one octave gets easy, swap in the full box: it adds the notes around it without moving your hand.',
  },
  {
    id: 'learn-a-scale', name: 'Scales', about: 'Any scale in any key', heading: 'Scales', fixedShape: true, suggestions: SCALE_STEPS,
    intro: 'Choose the ways you want to practise your scale. Start with one octave, in order and in thirds. When that gets easy, swap in the full box, which has every note within reach, or two octaves, which move up the neck. Two or three at a time is plenty.',
  },
  {
    id: 'speed', name: 'Speed', about: 'Play faster, in the rhythm you pick', heading: 'Speed', strenuous: true, suggestions: SPEED_STEPS,
    intro: 'You pick one plucking rhythm for all of them on the Speed page. Every exercise starts slowly and speeds up. Stay loose: when it gets tense or uneven, hold the tempo or go back a little. Stop if anything hurts.',
    climb: FAST_CLIMB, rhythms: PLUCKING,
  },
]

/** Undefined for your own routines. */
export const readyMade = (routineId: string): ReadyMade | undefined => READY_MADE.find(r => r.id === routineId)

export const OWN_GROUP = 'Your own'

/** Everything a ready-made routine can hold, in playing order. Nothing for your own routines. */
export function choicesFor(routineId: string, { exercises, chosen }: Pick<AppData, 'exercises' | 'chosen'>): Choice[] {
  const routine = readyMade(routineId)
  if (!routine) return []
  const own = routine.own ? exercises.map((e): Suggestion => ({ id: e.id, group: OWN_GROUP, exercise: asExercise(e) })) : []
  const all = [...routine.suggestions, ...own]
  const ids = chosen[routineId]
  // Exercises can be replaced in a newer version. When none of the chosen ones is left, start over.
  const usable = ids && (!ids.length || all.some(s => ids.includes(s.id))) ? ids : undefined
  return all.map(({ id, group, exercise, loops, everyLoops, standard }) => {
    const { climb } = routine
    const item = newItem(id, exercise, climb && { ...climb, everyLoops: everyLoops ?? climb.everyLoops })
    return { group, item: { ...item, loops: loops ?? item.loops }, chosen: usable?.includes(id) ?? !!standard }
  })
}

export const builtins = (data: Pick<AppData, 'exercises' | 'chosen'>): Routine[] =>
  READY_MADE.map(({ id, name }) => ({
    id, name, updatedAt: '2026-12-22T00:00:00.000Z',
    items: choicesFor(id, data).filter(c => c.chosen).map(c => c.item),
  }))

export const BUILTINS = builtins(emptyData())
