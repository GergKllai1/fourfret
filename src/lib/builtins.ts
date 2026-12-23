import { emptyData, type AppData, type Item, type Routine, type Settings } from './data'
import { availablePatterns, buildLoop, loopSeconds, type Exercise, type Pattern, type ScaleExercise, type Subdivision } from './music/exercises'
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
const stringCrossing: Exercise = { kind: 'stringCrossing', subdivision: 'eighths' }

/** Two notes per string up and back, once with each pair of fingers. */
const pairs = (fingers: [number, number][]): TabNote[] =>
  fingers.flatMap(pair =>
    [0, 1, 2, 3, 3, 2, 1, 0].flatMap(string => pair.map(finger => ({ string, fret: 4 + finger, finger, ticks: 6 }))),
  )

/** An exercise a ready-made routine can hold. */
export interface Suggestion {
  id: string
  hand: 'Plucking hand' | 'Fretting hand' | 'Both hands'
  exercise: Exercise
  loops?: number
  /** Part of the routine until you choose your own. */
  standard?: true
}

/** From easy to demanding. Fretting drills start at fret 5, where the stretch is smaller. */
export const WARM_UPS: Suggestion[] = [
  { id: 'open-strings', hand: 'Plucking hand', exercise: openStrings(), loops: 4, standard: true },
  { id: 'string-crossing', hand: 'Plucking hand', exercise: stringCrossing, standard: true },
  { id: 'drill-1234', hand: 'Fretting hand', exercise: chromatic([1, 2, 3, 4]), standard: true },
  { id: 'drill-1324', hand: 'Fretting hand', exercise: chromatic([1, 3, 2, 4]) },
  { id: 'drill-4321', hand: 'Fretting hand', exercise: chromatic([4, 3, 2, 1]) },
  {
    id: 'finger-pairs', hand: 'Fretting hand', loops: 3,
    exercise: {
      kind: 'custom', id: 'finger-pairs', name: 'Finger pairs',
      about: 'Two fingers at a time across the strings, all six pairs.',
      notes: pairs([[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]),
    },
  },
  { id: 'spider', hand: 'Fretting hand', exercise: { kind: 'spider', startFret: 5, subdivision: 'eighths' } },
  {
    id: 'hammer-ons', hand: 'Fretting hand', loops: 4,
    exercise: {
      kind: 'custom', id: 'hammer-ons', name: 'Hammer-ons',
      about: 'Pluck the first note of each pair and hammer on the second.',
      notes: pairs([[1, 2], [1, 3], [1, 4]]),
    },
  },
  { id: 'scale', hand: 'Both hands', exercise: scale() },
  { id: 'arpeggio', hand: 'Both hands', exercise: scale({ pattern: 'arpeggio' }) },
]

export const NEW_EXERCISES: Exercise[] = [
  scale(),
  chromatic([1, 2, 3, 4]),
  { kind: 'spider', startFret: 1, subdivision: 'eighths' },
  openStrings(),
  stringCrossing,
]

type StartSettings = Pick<Settings, 'bpm' | 'climb' | 'speedUp'>

export const newItem = (id: string, exercise: Exercise, { bpm, climb, speedUp }: StartSettings): Item => ({
  id, exercise: { ...exercise }, loops: defaultLoops(exercise), bpm, climb: speedUp ? { ...climb } : null,
})

export interface Choice {
  group: string
  item: Item
  chosen: boolean
}
type ChoiceData = Omit<AppData, 'lastUsed'>

const WARM_UP_BPM = 60

/** Your own exercises come last. The warm-up keeps a slow tempo whatever the default is. */
function warmUpChoices({ settings, exercises, chosen }: ChoiceData): Choice[] {
  const own = exercises.map(({ id, name, notes }) => ({
    id, hand: 'Your own' as const, exercise: { kind: 'custom' as const, id, name, notes }, loops: undefined, standard: undefined,
  }))
  const start = { ...settings, bpm: Math.min(WARM_UP_BPM, settings.bpm), speedUp: false }
  return [...WARM_UPS, ...own].map(({ id, hand, exercise, loops, standard }) => {
    const item = newItem(id, exercise, start)
    return { group: hand, item: { ...item, loops: loops ?? item.loops }, chosen: chosen['warm-up']?.includes(id) ?? !!standard }
  })
}

const RANGES: [Range, string][] = [['oneOctave', 'One octave'], ['fullBox', 'Full box'], ['twoOctaves', 'Two octaves']]
const PATTERNS: Pattern[] = ['straight', 'arpeggio', 'thirds', 'fourths', 'groupsOf3', 'groupsOf4']
/** Part of Learn a scale until you choose your own. */
const STANDARD_STEPS: Record<string, string> = {
  'oneOctave-straight': 'one-octave',
  'oneOctave-arpeggio': 'chord-notes',
  'oneOctave-thirds': 'thirds',
  'fullBox-straight': 'whole-position',
  'twoOctaves-straight': 'two-octaves',
}

/** Every range with every pattern that goes with it. */
function scaleChoices({ settings, chosen }: ChoiceData): Choice[] {
  return RANGES.flatMap(([range, group]) =>
    PATTERNS.filter(pattern => availablePatterns('major', range).some(p => p.id === pattern)).map(pattern => {
      const standard = STANDARD_STEPS[`${range}-${pattern}`]
      const id = standard ?? `${range}-${pattern}`
      const exercise = scale({ range, pattern })
      const item = newItem(id, exercise, settings)
      return { group, item: { ...item, loops: Math.min(10, item.loops!) }, chosen: chosen['learn-a-scale']?.includes(id) ?? !!standard }
    }),
  )
}

const inE = (settings: Partial<ScaleExercise>) => scale({ root: 4, scale: 'minor', ...settings })
const SPEED_STEPS: Suggestion[] = [
  { id: 'sixteenths', hand: 'Plucking hand', exercise: openStrings('sixteenths'), standard: true },
  { id: 'gallop', hand: 'Plucking hand', exercise: openStrings('gallop'), standard: true },
  { id: 'reverse-gallop', hand: 'Plucking hand', exercise: openStrings('reverseGallop'), standard: true },
  { id: 'triplets', hand: 'Plucking hand', exercise: openStrings('triplets') },
  { id: 'gallop-bar', hand: 'Both hands', exercise: inE({ subdivision: 'gallop', stay: 'bar' }), standard: true },
  { id: 'gallop-beat', hand: 'Both hands', exercise: inE({ subdivision: 'gallop', stay: 'beat' }), standard: true },
  { id: 'reverse-gallop-beat', hand: 'Both hands', exercise: inE({ subdivision: 'reverseGallop', stay: 'beat' }) },
  { id: 'sixteenths-beat', hand: 'Both hands', exercise: inE({ subdivision: 'sixteenths', stay: 'beat' }) },
  { id: 'gallop-run', hand: 'Both hands', exercise: inE({ subdivision: 'gallop' }) },
  { id: 'drill', hand: 'Both hands', exercise: chromatic([1, 2, 3, 4], 'sixteenths') },
]

/** Speeds up from the start, whatever the default is. Long loops get there in bigger steps. */
function speedChoices({ settings, chosen }: ChoiceData): Choice[] {
  return SPEED_STEPS.map(({ id, hand, exercise, standard }) => {
    const long = loopSeconds(buildLoop(exercise, 24, []), 60) > 20
    const step = Math.min(20, settings.climb.step * (long ? 2 : 1))
    const climb = { ...settings.climb, step, everyLoops: 1 }
    const item = newItem(id, exercise, { ...settings, climb, speedUp: true })
    return { group: hand, item, chosen: chosen.speed?.includes(id) ?? !!standard }
  })
}

const READY_MADE: { id: string; name: string; choices: (data: ChoiceData) => Choice[] }[] = [
  { id: 'warm-up', name: 'Warm-up', choices: warmUpChoices },
  { id: 'learn-a-scale', name: 'Learn a scale', choices: scaleChoices },
  { id: 'speed', name: 'Speed', choices: speedChoices },
]

/** Everything a ready-made routine can hold, in playing order. Nothing for your own routines. */
export const choicesFor = (routineId: string, data: ChoiceData): Choice[] =>
  READY_MADE.find(r => r.id === routineId)?.choices(data) ?? []

export const builtins = (data: ChoiceData): Routine[] =>
  READY_MADE.map(({ id, name, choices }) => ({
    id, name, updatedAt: '2026-12-22T00:00:00.000Z',
    items: choices(data).filter(c => c.chosen).map(c => c.item),
  }))

export const BUILTINS = builtins(emptyData())
