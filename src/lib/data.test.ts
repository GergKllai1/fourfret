import { expect, test } from 'vitest'
import { BUILTINS } from './builtins'
import { emptyData, parseData, type AppData, type Item } from './data'
import { buildLoop } from './music/exercises'

const item: Item = {
  id: 'i1', loops: 20, bpm: 60, climb: { step: 5, everyLoops: 2, target: 100, lastLoops: 2 },
  exercise: {
    kind: 'scale', root: 7, scale: 'major', range: 'oneOctave', route: 'standard',
    pattern: 'straight', direction: 'upDown', subdivision: 'eighths',
  },
}
const full = (): AppData => ({
  ...emptyData(),
  chosen: { 'warm-up': ['spider'], 'learn-a-scale': ['thirds'] },
  lastUsed: { 'warm-up/scale': item, 'warm-up/spider': { bpm: 80, climb: null, loops: null } },
})

test('round-trips', () => {
  expect(parseData(JSON.stringify(emptyData()))).toEqual(emptyData())
  expect(parseData(JSON.stringify(full()))).toEqual(full())
})

const withChange = (change: object) => ({ ...full(), lastUsed: { 'warm-up/scale': { ...item, ...change } } })
const withExercise = (change: object) => withChange({ exercise: { ...item.exercise, ...change } })

test.each<[string, unknown]>([
  ['another version', { ...full(), version: 2 }],
  ['a list', []],
  ['null', null],
  ['a slow tempo', withChange({ bpm: 20 })],
  ['a tempo that is text', withChange({ bpm: '60' })],
  ['no loops', withChange({ loops: 0 })],
  ['a target that is too fast', withChange({ climb: { target: 300 } })],
  ['an exercise that is text', withChange({ exercise: 'spider' })],
  ['an unknown rhythm', withExercise({ subdivision: 'swing' })],
  ['an unknown scale', withExercise({ scale: 'bebop' })],
  ['a built-in object key as scale', withExercise({ scale: 'constructor' })],
  ['an unknown root', withExercise({ root: 12 })],
  ['a fret count nobody has', { ...full(), settings: { ...emptyData().settings, maxFret: 5 } }],
  ['a volume above full', { ...full(), settings: { ...emptyData().settings, noteVolume: 2 } }],
  ['a choice that is not a list', { ...full(), chosen: { 'warm-up': 'spider' } }],
])('rejects %s', (_, data) => expect(parseData(JSON.stringify(data))).toBeNull())

test('rejects text that is not JSON', () => expect(parseData('hello')).toBeNull())

test('the routine played last is optional text', () => {
  const played = { ...full(), lastRoutine: 'speed' }
  expect(parseData(JSON.stringify(played))).toEqual(played)
  expect(parseData(JSON.stringify(full()))).not.toHaveProperty('lastRoutine')
  expect(parseData(JSON.stringify({ ...full(), lastRoutine: 3 }))).toBeNull()
})

test('plays a saved reverse gallop as a gallop', () =>
  expect(parseData(JSON.stringify(withExercise({ subdivision: 'reverseGallop' })))).toEqual(withExercise({ subdivision: 'gallop' })))

test('reads data from before choices and the count-in', () => {
  const { chosen: _, ...before } = full()
  const { countIn: __, ...settings } = emptyData().settings
  expect(parseData(JSON.stringify({ ...before, settings }))).toEqual({ ...full(), chosen: {} })
  expect(parseData(JSON.stringify({ ...before, warmUp: null }))).toMatchObject({ chosen: {} })
  expect(parseData(JSON.stringify({ ...before, warmUp: ['spider'] }))!.chosen).toEqual({ 'warm-up': ['spider'] })
})

test('the standard routines fit every bass', () => {
  expect(BUILTINS.map(r => [r.id, r.items.map(i => i.loops)])).toEqual([
    ['warm-up', [10, 5, 20]],
    ['learn-a-scale', [10, 10, 10]],
    ['speed', [5, 10]],
  ])
  for (const { exercise } of BUILTINS.flatMap(r => r.items)) expect(buildLoop(exercise, 20).exercise).toEqual(exercise)
})
