import { asExercise, emptyData, type AppData, type Climb, type Item, type Routine, type Settings } from './data'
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
  /** The heading it is listed under. */
  group: string
  exercise: Exercise
  loops?: number
  /** Part of the routine until you choose your own. */
  standard?: boolean
}

/** From easy to demanding. Fretting drills start at fret 5, where the stretch is smaller. */
export const WARM_UPS: Suggestion[] = [
  { id: 'open-strings', group: 'Plucking hand', exercise: openStrings(), loops: 4, standard: true },
  { id: 'string-crossing', group: 'Plucking hand', exercise: stringCrossing, standard: true },
  { id: 'drill-1234', group: 'Fretting hand', exercise: chromatic([1, 2, 3, 4]), standard: true },
  { id: 'drill-1324', group: 'Fretting hand', exercise: chromatic([1, 3, 2, 4]) },
  { id: 'drill-4321', group: 'Fretting hand', exercise: chromatic([4, 3, 2, 1]) },
  {
    id: 'finger-pairs', group: 'Fretting hand', loops: 3,
    exercise: {
      kind: 'custom', id: 'finger-pairs', name: 'Finger pairs',
      about: 'Two fingers at a time across the strings, all six pairs.',
      notes: pairs([[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]),
    },
  },
  { id: 'spider', group: 'Fretting hand', exercise: { kind: 'spider', startFret: 5, subdivision: 'eighths' } },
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

type StartSettings = Pick<Settings, 'bpm' | 'climb' | 'speedUp'>

export const newItem = (id: string, exercise: Exercise, { bpm, climb, speedUp }: StartSettings): Item => ({
  id, exercise: { ...exercise }, loops: defaultLoops(exercise), bpm, climb: speedUp ? { ...climb } : null,
})

export interface Choice {
  group: string
  item: Item
  chosen: boolean
}
const RANGES: [Range, string][] = [['oneOctave', 'One octave'], ['fullBox', 'Full box'], ['twoOctaves', 'Two octaves']]
const PATTERN_ORDER: Pattern[] = ['straight', 'arpeggio', 'thirds', 'fourths', 'groupsOf3', 'groupsOf4']
/** Part of Learn a scale until you choose your own. */
const STANDARD_STEPS: Record<string, string> = {
  'oneOctave-straight': 'one-octave',
  'oneOctave-arpeggio': 'chord-notes',
  'oneOctave-thirds': 'thirds',
  'fullBox-straight': 'whole-position',
  'twoOctaves-straight': 'two-octaves',
}

/** Every range with every pattern that goes with it. */
const SCALE_STEPS: Suggestion[] = RANGES.flatMap(([range, group]) =>
  PATTERN_ORDER.filter(pattern => availablePatterns('major', range).some(p => p.id === pattern)).map(pattern => {
    const standard = STANDARD_STEPS[`${range}-${pattern}`]
    const exercise = scale({ range, pattern })
    const loops = Math.min(10, defaultLoops(exercise))
    return { id: standard ?? `${range}-${pattern}`, group, exercise, loops, standard: !!standard }
  }),
)

const inE = (settings: Partial<ScaleExercise>) => scale({ root: 4, scale: 'minor', ...settings })
const SPEED_STEPS: Suggestion[] = [
  { id: 'sixteenths', group: 'Plucking hand', exercise: openStrings('sixteenths'), standard: true },
  { id: 'gallop', group: 'Plucking hand', exercise: openStrings('gallop'), standard: true },
  { id: 'reverse-gallop', group: 'Plucking hand', exercise: openStrings('reverseGallop'), standard: true },
  { id: 'triplets', group: 'Plucking hand', exercise: openStrings('triplets') },
  { id: 'gallop-bar', group: 'Both hands', exercise: inE({ subdivision: 'gallop', stay: 'bar' }), standard: true },
  { id: 'gallop-beat', group: 'Both hands', exercise: inE({ subdivision: 'gallop', stay: 'beat' }), standard: true },
  { id: 'reverse-gallop-beat', group: 'Both hands', exercise: inE({ subdivision: 'reverseGallop', stay: 'beat' }) },
  { id: 'sixteenths-beat', group: 'Both hands', exercise: inE({ subdivision: 'sixteenths', stay: 'beat' }) },
  { id: 'gallop-run', group: 'Both hands', exercise: inE({ subdivision: 'gallop' }) },
  { id: 'drill', group: 'Both hands', exercise: chromatic([1, 2, 3, 4], 'sixteenths') },
]

/** Long loops speed up in bigger steps. */
function speedClimb({ climb }: Settings, exercise: Exercise): Climb {
  const long = loopSeconds(buildLoop(exercise, 24, []), 60) > 20
  return { ...climb, step: Math.min(20, climb.step * (long ? 2 : 1)), everyLoops: 1 }
}

interface ReadyMade {
  id: string
  name: string
  /** Heading and text above its exercises. */
  heading: string
  intro: string
  suggestions: Suggestion[]
  start: (settings: Settings, exercise: Exercise) => StartSettings
  /** Can also hold the exercises you wrote. */
  own?: true
  /** Range and pattern tell its exercises apart, so they can't be changed. */
  fixedShape?: true
  /** Always reminds you to stop when it hurts. */
  strenuous?: true
}

const READY_MADE: ReadyMade[] = [
  {
    id: 'warm-up', name: 'Warm-up', heading: 'Your warm-up', own: true, suggestions: WARM_UPS,
    intro: 'Loosen your shoulders, arms and hands first. Then start slowly and gently, and stop if anything hurts. Five to ten minutes is plenty.',
    start: settings => ({ ...settings, bpm: Math.min(60, settings.bpm), speedUp: false }),
  },
  {
    id: 'learn-a-scale', name: 'Learn a scale', heading: 'Learn a scale', fixedShape: true, suggestions: SCALE_STEPS,
    intro: 'Choose the ways you want to practise your scale. Start with one octave up and back, and add more as it gets easy. Three to five at a time is plenty.',
    start: settings => settings,
  },
  {
    id: 'speed', name: 'Speed', heading: 'Speed', strenuous: true, suggestions: SPEED_STEPS,
    intro: 'Every exercise starts slowly and speeds up. Stay loose: when it gets tense or uneven, hold the tempo or go back a little. Stop if anything hurts.',
    start: (settings, exercise) => ({ ...settings, climb: speedClimb(settings, exercise), speedUp: true }),
  },
]

/** Undefined for your own routines. */
export const readyMade = (routineId: string): ReadyMade | undefined => READY_MADE.find(r => r.id === routineId)

export const OWN_GROUP = 'Your own'

/** Everything a ready-made routine can hold, in playing order. Nothing for your own routines. */
export function choicesFor(routineId: string, { settings, exercises, chosen }: Omit<AppData, 'lastUsed'>): Choice[] {
  const routine = readyMade(routineId)
  if (!routine) return []
  const own = routine.own ? exercises.map((e): Suggestion => ({ id: e.id, group: OWN_GROUP, exercise: asExercise(e) })) : []
  return [...routine.suggestions, ...own].map(({ id, group, exercise, loops, standard }) => {
    const item = newItem(id, exercise, routine.start(settings, exercise))
    return { group, item: { ...item, loops: loops ?? item.loops }, chosen: chosen[routineId]?.includes(id) ?? !!standard }
  })
}

export const builtins = (data: Omit<AppData, 'lastUsed'>): Routine[] =>
  READY_MADE.map(({ id, name }) => ({
    id, name, updatedAt: '2026-12-22T00:00:00.000Z',
    items: choicesFor(id, data).filter(c => c.chosen).map(c => c.item),
  }))

export const BUILTINS = builtins(emptyData())
