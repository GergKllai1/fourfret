import { expect, test } from 'vitest'
import { BUILTINS, WARM_UPS } from './builtins'
import { emptyData, mergeImport, parseData, type AppData, type Item, type OwnExercise, type Routine } from './data'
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
    { ...item, id: 'i3', exercise: { kind: 'spider', startFret: 1, subdivision: 'gallop', stay: 'bar' } },
    { ...item, id: 'i4', exercise: { kind: 'openStrings', subdivision: 'sixteenths' } },
    { ...item, id: 'i5', exercise: { kind: 'stringCrossing', subdivision: 'eighths' } },
    { ...item, id: 'i6', exercise: { kind: 'custom', id: 'c1', name: 'My tab', notes: [{ string: 3, fret: 2, ticks: 4 }] } },
    { ...item, id: 'i7', exercise: { kind: 'zigzag', startFret: 5, subdivision: 'eighths', stay: 'beat' } },
  ],
}
const fingering: Fingering = {
  id: 'f1', name: 'My G', updatedAt: '2026-12-22T10:00:00.000Z', scale: 'major', range: 'oneOctave', route: 'standard',
  rootString: 0, notes: [{ string: 0, offset: 0, finger: 2 }, { string: 0, offset: 2, finger: 4 }],
}
const own: OwnExercise = {
  id: 'c1', name: 'My tab', updatedAt: '2026-12-22T10:00:00.000Z',
  notes: [{ string: 0, fret: 5, ticks: 6 }, { string: 0, fret: 0, ticks: 6, rest: true }, { string: 1, fret: 7, ticks: 12, finger: 4 }],
}
const full = (): AppData => ({ ...emptyData(), exercises: [own], chosen: { 'warm-up': ['spider', 'c1'], 'learn-a-scale': ['thirds'] }, routines: [routine], fingerings: [fingering], lastUsed: { 'warm-up/warm-up-1': item } })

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
  ['an unknown rhythm', withExercise({ subdivision: 'swing' })],
  ['an unknown stay', withExercise({ stay: 'week' })],
  ['an unknown scale', withExercise({ scale: 'bebop' })],
  ['a built-in object key as scale', withExercise({ scale: 'constructor' })],
  ['an unknown root', withExercise({ root: 12 })],
  ['a repeated finger', withItem({ exercise: { kind: 'chromatic', order: [1, 1, 2, 3], startFret: 5, subdivision: 'eighths' } })],
  ['a start fret off the nut', withItem({ exercise: { kind: 'spider', startFret: 0, subdivision: 'eighths' } })],
  ['a zigzag from the open string', withItem({ exercise: { kind: 'zigzag', startFret: 0, subdivision: 'eighths' } })],
  ['a fingering outside its scale', withFingering({ notes: [{ string: 0, offset: 1, finger: 1 }, { string: 0, offset: 2, finger: 1 }] })],
  ['a fifth string', withFingering({ notes: [{ string: 4, offset: 0, finger: 1 }, { string: 0, offset: 2, finger: 1 }] })],
  ['a fingering with one note', withFingering({ notes: [{ string: 0, offset: 0, finger: 1 }] })],
  ['a fret count nobody has', { ...full(), settings: { ...emptyData().settings, maxFret: 5 } }],
  ['a volume above full', { ...full(), settings: { ...emptyData().settings, noteVolume: 2 } }],
  ['a remembered change that is wrong', { ...full(), lastUsed: { 'warm-up/warm-up-1': { bpm: 5 } } }],
  ['a choice that is not a list', { ...full(), chosen: { 'warm-up': 'spider' } }],
  ['an own exercise without notes', { ...full(), exercises: [{ ...own, notes: [] }] }],
  ['an own exercise with only rests', { ...full(), exercises: [{ ...own, notes: [own.notes[1]] }] }],
  ['a note off the neck', { ...full(), exercises: [{ ...own, notes: [{ string: 0, fret: 25, ticks: 6 }] }] }],
  ['a note without length', withItem({ exercise: { kind: 'custom', id: 'c1', name: 'x', notes: [{ string: 0, fret: 5, ticks: 0 }] } })],
  ['a date that is not one', { ...full(), routines: [{ ...routine, updatedAt: 'yesterday' }] }],
  ['two routines with the same id', { ...full(), routines: [routine, routine] }],
])('rejects %s', (_, data) => expect(parseData(JSON.stringify(data))).toBeNull())

test('rejects text that is not JSON', () => expect(parseData('hello')).toBeNull())

test('import keeps the newer copy, adds new entries and brings the settings along', () => {
  const older = '2026-01-01T00:00:00.000Z'
  const newer = '2027-01-01T00:00:00.000Z'
  const current = full()
  const imported: AppData = {
    ...emptyData(),
    settings: { ...emptyData().settings, maxFret: 24 },
    routines: [{ ...routine, name: 'Old', updatedAt: older }, { ...routine, id: 'r2', name: 'New' }],
    fingerings: [{ ...fingering, name: 'Newer', updatedAt: newer }],
    exercises: [{ ...own, name: 'Old', updatedAt: older }, { ...own, id: 'c2' }],
  }
  const merged = mergeImport(current, imported)
  expect(merged.routines.map(r => r.name)).toEqual(['Mine', 'New'])
  expect(merged.fingerings.map(f => f.name)).toEqual(['Newer'])
  expect(merged.exercises.map(e => [e.id, e.name])).toEqual([['c1', 'My tab'], ['c2', 'My tab']])
  expect(merged.settings).toEqual(imported.settings)
  expect(merged.lastUsed).toEqual(imported.lastUsed)
})

test('the routine played last is optional text', () => {
  const played = { ...full(), lastRoutine: 'speed' }
  expect(parseData(JSON.stringify(played))).toEqual(played)
  expect(parseData(JSON.stringify(full()))).not.toHaveProperty('lastRoutine')
  expect(parseData(JSON.stringify({ ...full(), lastRoutine: 3 }))).toBeNull()
})

test('reads data saved when exercises had minutes', () => {
  const { countIn: _, ...settings } = emptyData().settings
  const { loops: __, ...old } = { ...item, minutes: 3, climb: { step: 5, everyLoops: 2, target: 100 } }
  const saved = { ...full(), settings, routines: [{ ...routine, items: [old] }], lastUsed: { 'warm-up/warm-up-1': old } }
  // One octave up and down takes 8 seconds at 60 BPM.
  const upgraded = { ...item, loops: 23 }
  expect(parseData(JSON.stringify(saved))).toEqual({
    ...full(), routines: [{ ...routine, items: [upgraded] }], lastUsed: { 'warm-up/warm-up-1': upgraded },
  })
})

test('plays a saved reverse gallop as a gallop', () => {
  const withRhythm = (subdivision: string) => {
    const saved = { ...item, exercise: { kind: 'openStrings', subdivision } }
    return { ...full(), routines: [{ ...routine, items: [saved] }], lastUsed: { 'speed/bar-each': saved, 'speed/run': { bpm: 80 } } }
  }
  expect(parseData(JSON.stringify(withRhythm('reverseGallop')))).toEqual(withRhythm('gallop'))
})

test('forgets the starting tempo that settings used to hold', () => {
  const settings = { ...emptyData().settings, maxFret: 24, bpm: 80, climb: item.climb, speedUp: true }
  expect(parseData(JSON.stringify({ ...full(), settings }))!.settings).toEqual({ ...emptyData().settings, maxFret: 24 })
})

test('reads data from before own exercises and choices', () => {
  const { exercises: _, chosen: __, ...before } = full()
  expect(parseData(JSON.stringify(before))).toEqual({ ...full(), exercises: [], chosen: {} })
  expect(parseData(JSON.stringify({ ...before, warmUp: null }))).toMatchObject({ chosen: {} })
  expect(parseData(JSON.stringify({ ...before, warmUp: ['spider'] }))!.chosen).toEqual({ 'warm-up': ['spider'] })
})

test('an own routine keeps the zigzag saved before it could be moved', () => {
  const old: Exercise = {
    kind: 'custom', id: 'zigzag', name: 'Zigzag', about: 'Open string, then frets 1 to 4 with one finger each, on every string and back.',
    notes: [{ string: 0, fret: 0, finger: 0, ticks: 6 }, { string: 0, fret: 2, finger: 2, ticks: 6 }],
  }
  const saved = { ...full(), routines: [{ ...routine, items: [{ ...item, exercise: old }] }] }
  expect(parseData(JSON.stringify(saved))).toEqual(saved)
})

test('an import brings its last routine, or leaves the one here', () => {
  const here = { ...emptyData(), lastRoutine: 'speed' }
  expect(mergeImport(here, { ...emptyData(), lastRoutine: 'learn-a-scale' }).lastRoutine).toBe('learn-a-scale')
  expect(mergeImport(here, emptyData()).lastRoutine).toBe('speed')
})

test('built-in routines are valid', () => {
  expect(BUILTINS.map(r => [r.id, r.items.map(i => i.loops)])).toEqual([
    ['warm-up', [10, 5, 20]],
    ['learn-a-scale', [10, 10, 10]],
    ['speed', [5, 10]],
  ])
  const all = WARM_UPS.map((w, i) => ({ ...item, id: String(i), exercise: w.exercise }))
  expect(parseData(JSON.stringify({ ...emptyData(), routines: [{ ...routine, items: all }] }))).not.toBeNull()
  expect(parseData(JSON.stringify({ ...emptyData(), routines: BUILTINS }))).not.toBeNull()
  for (const { exercise } of BUILTINS.flatMap(r => r.items)) expect(buildLoop(exercise, 20, []).exercise).toEqual(exercise)
})
