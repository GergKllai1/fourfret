import { emptyData, type Item, type Routine, type Settings } from './data'
import type { Exercise, ScaleExercise } from './music/exercises'
import { defaultLoops } from './routines'

const scale = (settings: Partial<ScaleExercise> = {}): Exercise => ({
  kind: 'scale', root: 7, scale: 'major', range: 'oneOctave', route: 'standard',
  pattern: 'straight', direction: 'upDown', subdivision: 'eighths', ...settings,
})
const chromatic = (...order: [number, number, number, number]): Exercise => ({
  kind: 'chromatic', order, startFret: 5, subdivision: 'eighths',
})
const openStrings: Exercise = { kind: 'openStrings', subdivision: 'eighths' }
const stringCrossing: Exercise = { kind: 'stringCrossing', subdivision: 'eighths' }

export const NEW_EXERCISES: Exercise[] = [
  scale(),
  chromatic(1, 2, 3, 4),
  { kind: 'spider', startFret: 1, subdivision: 'eighths' },
  openStrings,
  stringCrossing,
]

type StartSettings = Pick<Settings, 'bpm' | 'climb' | 'speedUp'>

export const newItem = (id: string, exercise: Exercise, { bpm, climb, speedUp }: StartSettings): Item => ({
  id, exercise: { ...exercise }, loops: defaultLoops(exercise), bpm, climb: speedUp ? { ...climb } : null,
})

/** The ready-made routines. The warm-up keeps its tempo whatever the default mode is. */
export function builtins(settings: StartSettings): Routine[] {
  const routine = (id: string, name: string, items: [Exercise, { speedUp?: boolean; loops?: number }?][]): Routine => ({
    id,
    name,
    updatedAt: '2026-12-22T00:00:00.000Z',
    items: items.map(([exercise, { speedUp = settings.speedUp, loops } = {}], i) => {
      const item = newItem(`${id}-${i + 1}`, exercise, { ...settings, speedUp })
      return { ...item, loops: loops ?? item.loops }
    }),
  })
  return [
    routine('warm-up', 'Warm-up', [
      [openStrings, { speedUp: false, loops: 4 }],
      [stringCrossing, { speedUp: false }],
      [chromatic(1, 2, 3, 4), { speedUp: false }],
    ]),
    routine('learn-a-scale', 'Learn a scale', [
      [scale()],
      [scale({ range: 'twoOctaves' })],
      [scale({ pattern: 'thirds' })],
      [scale({ pattern: 'arpeggio' })],
    ]),
  ]
}

export const BUILTINS = builtins(emptyData().settings)
