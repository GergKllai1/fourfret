import { expect, test } from 'vitest'
import { BUILTINS } from './builtins'
import { emptyData, mergeImport, parseData, type AppData, type Item, type Routine } from './data'
import { buildLoop, type Exercise } from './music/exercises'
import type { Fingering } from './music/routes'

const scale: Exercise = {
  kind: 'scale', root: 7, scale: 'major', range: 'oneOctave', route: 'standard',
  pattern: 'straight', direction: 'upDown', subdivision: 'eighths', fingeringId: 'f1',
}
const item: Item = { id: 'i1', exercise: scale, loops: 20, bpm: 60, climb: { step: 5, everyLoops: 2, target: 100, lastLoops: 2 } }
const routine: Routine = {
  id: 'r1', name: 'Mine', updatedAt: '2026-12-22T10:00:00.000Z',
  items: [
    item,
    { ...item, id: 'i2', climb: null, loops: null, exercise: { kind: 'chromatic', order: [1, 3, 2, 4], startFret: 5, subdivision: 'triplets' } },
    { ...item, id: 'i3', exercise: { kind: 'spider', startFret: 1, subdivision: 'eighths' } },
    { ...item, id: 'i4', exercise: { kind: 'openStrings', subdivision: 'sixteenths' } },
    { ...item, id: 'i5', exercise: { kind: 'stringCrossing', subdivision: 'eighths' } },
  ],
}
const fingering: Fingering = {
  id: 'f1', name: 'My G', updatedAt: '2026-12-22T10:00:00.000Z', scale: 'major', range: 'oneOctave', route: 'standard',
  rootString: 0, notes: [{ string: 0, offset: 0, finger: 2 }, { string: 0, offset: 2, finger: 4 }],
}
const full = (): AppData => ({ ...emptyData(), routines: [routine], fingerings: [fingering], lastUsed: { 'warm-up/warm-up-1': item } })

test('round-trips', () => {
  expect(parseData(JSON.stringify(emptyData()))).toEqual(emptyData())
  expect(parseData(JSON.stringify(full()))).toEqual(full())
  const empty = { ...full(), routines: [{ ...routine, items: [] }] }
  expect(parseData(JSON.stringify(empty))).toEqual(empty)
})

const withItem = (change: object) => ({ ...full(), routines: [{ ...routine, items: [{ ...item, ...change }] }] })
const withExercise = (change: object) => withItem({ exercise: { ...scale, ...change } })
const withFingering = (change: object) => ({ ...full(), fingerings: [{ ...fingering, ...change }] })

test.each<[string, unknown]>([
  ['another version', { ...full(), version: 2 }],
  ['a list', []],
  ['null', null],
  ['routines that are not a list', { ...full(), routines: {} }],
  ['a slow tempo', withItem({ bpm: 20 })],
  ['a tempo that is text', withItem({ bpm: '60' })],
  ['no loops', withItem({ loops: 0 })],
  ['a climb that never climbs', withItem({ climb: { step: 0, everyLoops: 2, target: 100, lastLoops: 2 } })],
  ['an unknown exercise', withItem({ exercise: { kind: 'slap', subdivision: 'eighths' } })],
  ['an unknown scale', withExercise({ scale: 'bebop' })],
  ['a built-in object key as scale', withExercise({ scale: 'constructor' })],
  ['an unknown root', withExercise({ root: 12 })],
  ['a repeated finger', withItem({ exercise: { kind: 'chromatic', order: [1, 1, 2, 3], startFret: 5, subdivision: 'eighths' } })],
  ['a start fret off the nut', withItem({ exercise: { kind: 'spider', startFret: 0, subdivision: 'eighths' } })],
  ['a fingering outside its scale', withFingering({ notes: [{ string: 0, offset: 1, finger: 1 }, { string: 0, offset: 2, finger: 1 }] })],
  ['a fifth string', withFingering({ notes: [{ string: 4, offset: 0, finger: 1 }, { string: 0, offset: 2, finger: 1 }] })],
  ['a fingering with one note', withFingering({ notes: [{ string: 0, offset: 0, finger: 1 }] })],
  ['a fret count nobody has', { ...full(), settings: { ...emptyData().settings, maxFret: 5 } }],
  ['a volume above full', { ...full(), settings: { ...emptyData().settings, noteVolume: 2 } }],
  ['a starting tempo nobody can play', { ...full(), settings: { ...emptyData().settings, bpm: 500 } }],
  ['a remembered change that is wrong', { ...full(), lastUsed: { 'warm-up/warm-up-1': { bpm: 5 } } }],
  ['a date that is not one', { ...full(), routines: [{ ...routine, updatedAt: 'yesterday' }] }],
  ['two routines with the same id', { ...full(), routines: [routine, routine] }],
])('rejects %s', (_, data) => expect(parseData(JSON.stringify(data))).toBeNull())

test('rejects text that is not JSON', () => expect(parseData('hello')).toBeNull())

test('import keeps the newer copy, adds new entries and leaves settings alone', () => {
  const older = '2026-01-01T00:00:00.000Z'
  const newer = '2027-01-01T00:00:00.000Z'
  const current = full()
  const imported: AppData = {
    ...emptyData(),
    settings: { ...emptyData().settings, maxFret: 24 },
    routines: [{ ...routine, name: 'Old', updatedAt: older }, { ...routine, id: 'r2', name: 'New' }],
    fingerings: [{ ...fingering, name: 'Newer', updatedAt: newer }],
  }
  const merged = mergeImport(current, imported)
  expect(merged.routines.map(r => r.name)).toEqual(['Mine', 'New'])
  expect(merged.fingerings.map(f => f.name)).toEqual(['Newer'])
  expect(merged.settings).toEqual(current.settings)
  expect(merged.lastUsed).toEqual(current.lastUsed)
})

test('reads data saved when exercises had minutes', () => {
  const { bpm: _, climb: __, speedUp: ___, ...settings } = emptyData().settings
  const { loops: ____, ...old } = { ...item, minutes: 3, climb: { step: 5, everyLoops: 2, target: 100 } }
  const saved = { ...full(), settings, routines: [{ ...routine, items: [old] }], lastUsed: { 'warm-up/warm-up-1': old } }
  // One octave up and down takes 8 seconds at 60 BPM.
  const upgraded = { ...item, loops: 23 }
  expect(parseData(JSON.stringify(saved))).toEqual({
    ...full(), routines: [{ ...routine, items: [upgraded] }], lastUsed: { 'warm-up/warm-up-1': upgraded },
  })
})

test('built-in routines are valid', () => {
  expect(BUILTINS.map(r => [r.id, r.items.map(i => i.loops)])).toEqual([
    ['warm-up', [4, 20, 10]],
    ['learn-a-scale', [20, 10, 10, 20]],
  ])
  expect(parseData(JSON.stringify({ ...emptyData(), routines: BUILTINS }))).not.toBeNull()
  for (const { exercise } of BUILTINS.flatMap(r => r.items)) expect(buildLoop(exercise, 20, []).exercise).toEqual(exercise)
})
