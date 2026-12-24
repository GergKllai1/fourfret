import { expect, test } from 'vitest'
import { BUILTINS } from './builtins'
import { USUAL_CLIMB } from './data'
import type { Fingering } from './music/routes'
import { createStore } from './store.svelte'

function memory(initial: Record<string, string> = {}) {
  const items = { ...initial }
  return { items, getItem: (k: string) => items[k] ?? null, setItem: (k: string, v: string) => void (items[k] = v) }
}
const fingering: Fingering = {
  id: 'f1', name: 'Mine', updatedAt: '2026-01-01T00:00:00.000Z', scale: 'major', range: 'oneOctave', route: 'standard',
  rootString: 0, notes: [{ string: 0, offset: 0, finger: 2 }, { string: 0, offset: 2, finger: 4 }],
}

test('changes to a built-in item are remembered without touching the original', () => {
  const storage = memory()
  const original = structuredClone(BUILTINS)
  const store = createStore(storage)
  const [item] = store.routine('warm-up')!.items
  store.updateItem('warm-up', { ...item, bpm: 80 })
  expect(createStore(storage).routine('warm-up')!.items[0].bpm).toBe(80)
  expect(createStore(storage).data.routines).toEqual([])
  expect(BUILTINS).toEqual(original)
})

test('copying a built-in routine makes an editable one with the last-used settings', () => {
  const store = createStore(memory())
  store.updateItem('warm-up', { ...store.routine('warm-up')!.items[0], bpm: 80 })
  const copy = store.copyRoutine('warm-up')
  expect(copy).toMatchObject({ name: 'Warm-up (copy)' })
  expect(copy.items[0].bpm).toBe(80)
  expect(copy.items[0].id).not.toBe('open-strings')
  expect(store.isBuiltin(copy.id)).toBe(false)
  expect(store.isBuiltin('warm-up')).toBe(true)
  expect(store.routines.map(r => r.name)).toEqual([...BUILTINS.map(r => r.name), 'Warm-up (copy)'])
})

test('editing and deleting a routine', () => {
  const storage = memory()
  const store = createStore(storage)
  store.saveRoutine({ id: 'r1', name: 'Mine', updatedAt: '2026-01-01T00:00:00.000Z', items: [] })
  expect(store.routine('r1')!.updatedAt > '2026-01-01T00:00:00.000Z').toBe(true)
  const [item] = BUILTINS[0].items
  store.saveRoutine({ ...store.routine('r1')!, name: 'Renamed', items: [item] })
  store.updateItem('r1', { ...item, loops: 9 })
  expect(createStore(storage).routine('r1')).toMatchObject({ name: 'Renamed', items: [{ loops: 9 }] })
  store.deleteRoutine('r1')
  expect(createStore(storage).routine('r1')).toBeUndefined()
})

test('deleting a fingering clears it from every item that uses it', () => {
  const store = createStore(memory())
  store.saveFingering(fingering)
  store.saveFingering({ ...fingering, name: 'Renamed' })
  expect(store.data.fingerings.map(f => f.name)).toEqual(['Renamed'])
  const item = store.routine('learn-a-scale')!.items[0]
  if (item.exercise.kind !== 'scale') throw new Error('expected a scale')
  store.updateItem('learn-a-scale', { ...item, exercise: { ...item.exercise, fingeringId: 'f1' } })
  const copy = store.copyRoutine('learn-a-scale')
  store.deleteFingering('f1')
  expect(store.data.fingerings).toEqual([])
  expect(store.routine('learn-a-scale')!.items[0].exercise).not.toHaveProperty('fingeringId')
  expect(store.routine(copy.id)!.items[0].exercise).not.toHaveProperty('fingeringId')
})

test('a changed ready-made exercise still follows the original where it did not change', () => {
  const storage = memory()
  const store = createStore(storage)
  store.updateItem('learn-a-scale', { ...store.routine('learn-a-scale')!.items[0], loops: 40 })
  expect(JSON.parse(storage.items.fourfret).lastUsed).toEqual({ 'learn-a-scale/one-octave': { loops: 40 } })
})

test('one key for the whole routine', () => {
  const store = createStore(memory())
  const scales = (id: string) =>
    store.routine(id)!.items.flatMap(({ exercise: e }) => (e.kind === 'scale' ? [[e.root, e.scale, e.pattern]] : []))
  store.setKey('learn-a-scale', { root: 0 })
  store.setKey('learn-a-scale', { scale: 'minorPentatonic' })
  const patterns = ['straight', 'thirds']
  expect(scales('learn-a-scale')).toEqual(patterns.map(p => [0, 'minorPentatonic', p]))
  const copy = store.copyRoutine('learn-a-scale')
  store.setKey(copy.id, { root: 2 })
  expect(scales(copy.id).map(s => s[0])).toEqual([2, 2])
  expect(scales('learn-a-scale').map(s => s[0])).toEqual([0, 0])
})

test('a new key wins over a saved fingering that does not fit it', () => {
  const store = createStore(memory())
  // Ends 17 frets above its root, so it only fits the lowest keys.
  store.saveFingering({ ...fingering, notes: [{ string: 0, offset: 0, finger: 1 }, { string: 0, offset: 17, finger: 4 }] })
  const [item] = store.routine('learn-a-scale')!.items
  store.updateItem('learn-a-scale', { ...item, exercise: { ...item.exercise, fingeringId: 'f1' } as typeof item.exercise })
  store.setKey('learn-a-scale', { root: 5 })
  expect(store.routine('learn-a-scale')!.items[0].exercise).toMatchObject({ root: 5, fingeringId: 'f1' })
  store.setKey('learn-a-scale', { root: 0 })
  expect(store.routine('learn-a-scale')!.items[0].exercise).toMatchObject({ root: 0 })
  expect(store.routine('learn-a-scale')!.items[0].exercise).not.toHaveProperty('fingeringId')
})

test('changing or deleting your own exercise reaches every routine that uses it', () => {
  const storage = memory()
  const store = createStore(storage)
  const own = { id: 'c1', name: 'Mine', updatedAt: '', notes: [{ string: 0, fret: 5, ticks: 6 }] }
  store.saveExercise(own)
  const [item] = BUILTINS[0].items
  const { updatedAt: _, ...exercise } = own
  store.saveRoutine({ id: 'r1', name: 'R', updatedAt: '', items: [{ ...item, id: 'a', exercise: { kind: 'custom', ...exercise } }, item] })
  store.saveExercise({ ...own, name: 'Renamed', notes: [{ string: 1, fret: 7, ticks: 6 }] })
  const again = createStore(storage)
  expect(again.data.exercises.map(e => e.name)).toEqual(['Renamed'])
  expect(again.routine('r1')!.items[0].exercise).toMatchObject({ kind: 'custom', name: 'Renamed', notes: [{ fret: 7 }] })
  store.deleteExercise('c1')
  expect(store.data.exercises).toEqual([])
  expect(store.routine('r1')!.items.map(i => i.id)).toEqual([item.id])
})

test('choosing the warm-up exercises', () => {
  const storage = memory()
  const store = createStore(storage)
  const ids = () => createStore(storage).routine('warm-up')!.items.map(i => i.id)
  const start = store.routine('warm-up')!.items.map(i => i.id)
  expect(start).toEqual(['drill-1234', 'zigzag', 'spider'])
  store.choose('warm-up', 'open-strings', true)
  store.choose('warm-up', 'zigzag', false)
  expect(ids()).toEqual(['open-strings', 'drill-1234', 'spider'])
  store.updateItem('warm-up', { ...store.routine('warm-up')!.items[2], loops: 5 })
  store.choose('warm-up', 'spider', false)
  store.choose('warm-up', 'spider', true)
  expect(store.routine('warm-up')!.items[2].loops).toBe(5)
})

test('your own exercises can be part of the warm-up', () => {
  const store = createStore(memory())
  const own = { id: 'c1', name: 'Mine', updatedAt: '', notes: [{ string: 0, fret: 5, ticks: 6 }] }
  store.saveExercise(own)
  expect(store.routine('warm-up')!.items).toHaveLength(3)
  store.choose('warm-up', 'c1', true)
  store.saveExercise({ ...own, name: 'Renamed' })
  expect(store.routine('warm-up')!.items[3]).toMatchObject({ id: 'c1', exercise: { name: 'Renamed' } })
  store.deleteExercise('c1')
  expect(store.routine('warm-up')!.items).toHaveLength(3)
})

test('choosing the exercises of Scales, in the key it has', () => {
  const storage = memory()
  const store = createStore(storage)
  const scales = () =>
    createStore(storage).routine('learn-a-scale')!.items.flatMap(({ id, exercise: e }) => (e.kind === 'scale' ? [[id, e.root, e.scale]] : []))
  expect(store.choices('learn-a-scale')).toHaveLength(17)
  store.setKey('learn-a-scale', { root: 4, scale: 'phrygian' })
  expect(store.choices('learn-a-scale').every(c => c.item.exercise.kind === 'scale' && c.item.exercise.root === 4)).toBe(true)
  store.choose('learn-a-scale', 'oneOctave-fourths', true)
  expect(scales()).toEqual(['one-octave', 'thirds', 'oneOctave-fourths'].map(id => [id, 4, 'phrygian']))
  store.setKey('learn-a-scale', { root: 0, scale: 'dorian' })
  store.choose('learn-a-scale', 'two-octaves', true)
  expect(scales().at(-1)).toEqual(['two-octaves', 0, 'dorian'])
  expect(store.routine('warm-up')!.items).toHaveLength(3)
})

test('one tempo for the whole routine', () => {
  const store = createStore(memory())
  const climb = { step: 2, everyLoops: 4, target: 120, lastLoops: 8 }
  const tempos = (id: string) => store.routine(id)!.items.map(i => [i.bpm, i.climb])
  store.setTempo('warm-up', { bpm: 90 })
  store.setTempo('warm-up', { speedUp: true })
  store.setClimb('warm-up', climb)
  expect(tempos('warm-up')).toEqual(Array(3).fill([90, climb]))
  store.choose('warm-up', 'drill-1324', true)
  expect(tempos('warm-up')).toEqual(Array(4).fill([90, climb]))
  const [first] = store.routine('warm-up')!.items
  store.updateItem('warm-up', { ...first, climb: { ...climb, target: 200 } })
  store.setTempo('warm-up', { speedUp: true })
  expect(store.routine('warm-up')!.items[0].climb!.target).toBe(200)
  store.setTempo('warm-up', { speedUp: false })
  expect(tempos('warm-up')).toEqual(Array(4).fill([90, null]))
  expect(tempos('learn-a-scale')).toEqual(Array(2).fill([60, null]))
})

test('one way of speeding up for the whole routine', () => {
  const store = createStore(memory())
  const climbs = () => store.routine('speed')!.items.map(i => i.climb)
  const usual = { ...USUAL_CLIMB, everyLoops: 1 }
  expect(climbs()).toEqual(Array(2).fill(usual))
  store.updateItem('speed', { ...store.routine('speed')!.items[0], climb: { ...usual, step: 10 } })
  store.setClimb('speed', { target: 140 })
  expect(climbs().map(c => [c!.step, c!.target])).toEqual([[10, 140], [5, 140]])
  store.setClimb('speed', { step: 2 })
  store.choose('speed', 'run', true)
  expect(climbs()).toEqual(Array(3).fill({ ...usual, step: 2, target: 140 }))
  store.setClimb('learn-a-scale', { step: 2 })
  expect(store.routine('learn-a-scale')!.items.every(i => i.climb === null)).toBe(true)
})

test('the warm-up speeds up from 60 to 100, with more loops of the short spider at each tempo', () => {
  const store = createStore(memory())
  const plan = () => store.routine('warm-up')!.items.map(i => [i.bpm, i.climb?.everyLoops, i.climb?.target])
  const usual = [[60, 1, 100], [60, 1, 100], [60, 4, 100]]
  expect(plan()).toEqual(usual)
  for (const id of ['spider', 'zigzag']) {
    store.choose('warm-up', id, false)
    store.choose('warm-up', id, true)
    expect(plan()).toEqual(usual)
  }
  store.setTempo('warm-up', { speedUp: false })
  store.setTempo('warm-up', { speedUp: true })
  expect(plan()).toEqual(usual)
})

test('an exercise keeps its own number of loops while it is out of the routine', () => {
  const store = createStore(memory())
  const spider = () => store.routine('warm-up')!.items[2]
  store.updateItem('warm-up', { ...spider(), climb: { ...spider().climb!, everyLoops: 6 } })
  store.choose('warm-up', 'spider', false)
  store.choose('warm-up', 'spider', true)
  expect(spider().climb!.everyLoops).toBe(6)
})

test('Speed gets its own way of speeding up back', () => {
  const store = createStore(memory())
  const before = store.routine('speed')!.items.map(i => i.climb)
  store.setTempo('speed', { speedUp: false })
  expect(store.routine('speed')!.items.every(i => !i.climb)).toBe(true)
  store.setTempo('speed', { speedUp: true })
  expect(store.routine('speed')!.items.map(i => i.climb)).toEqual(before)
  expect(store.usualClimb('speed', 'run')).toEqual(before[0])
  expect(store.usualClimb('some-routine', 'some-item')).toEqual(USUAL_CLIMB)
})

test('an exercise added while the others speed up differently keeps its own way', () => {
  const store = createStore(memory())
  const usual = store.usualClimb('speed', 'run')
  const [first] = store.routine('speed')!.items
  store.updateItem('speed', { ...first, climb: { step: 10, everyLoops: 4, target: 200, lastLoops: 8 } })
  store.choose('speed', 'run', true)
  expect(store.routine('speed')!.items.find(i => i.id === 'run')!.climb).toEqual(usual)
})

test('one rhythm for all of Speed, also for exercises added later', () => {
  const storage = memory()
  const store = createStore(storage)
  const rhythms = () => createStore(storage).routine('speed')!.items.map(({ exercise: e }) => e.kind !== 'custom' && e.subdivision)
  expect(rhythms()).toEqual(Array(2).fill('gallop'))
  store.setRhythm('speed', 'triplets')
  store.choose('speed', 'finger-drill', true)
  expect(rhythms()).toEqual(Array(3).fill('triplets'))
  store.saveRoutine({ id: 'r1', name: 'R', updatedAt: '', items: [
    { ...BUILTINS[0].items[0], exercise: { kind: 'custom', id: 'c1', name: 'x', notes: [{ string: 0, fret: 5, ticks: 6 }] } },
  ] })
  store.setRhythm('r1', 'triplets')
  expect(store.routine('r1')!.items[0].exercise).not.toHaveProperty('subdivision')
})

test('a change to one exercise in speed leaves the others alone', () => {
  const store = createStore(memory())
  const scales = () =>
    store.routine('speed')!.items.flatMap(({ exercise: e }) => (e.kind === 'scale' ? [[e.root, e.scale, e.subdivision]] : []))
  const [first, second] = store.routine('speed')!.items
  if (first.exercise.kind !== 'scale') throw new Error('expected a scale')
  store.updateItem('speed', { ...first, exercise: { ...first.exercise, direction: 'down' } })
  expect(store.routine('speed')!.items[1]).toEqual(second)
  store.setKey('speed', { root: 9, scale: 'major' })
  expect(scales()).toEqual(Array(2).fill([9, 'major', 'gallop']))
  store.choose('speed', 'run', true)
  expect(scales()).toEqual(Array(3).fill([9, 'major', 'gallop']))
})

test('an exercise that is played in another key because its own does not fit stays in the key of its routine', () => {
  const store = createStore(memory())
  store.choose('speed', 'run', true)
  store.setKey('speed', { root: 3, scale: 'minorPentatonic' })
  const run = () => store.routine('speed')!.items[2]
  const played = store.loop(run().exercise).exercise
  if (played.kind !== 'scale') throw new Error('expected a scale')
  expect(played.root).not.toBe(3)
  store.updateItem('speed', { ...run(), exercise: { ...played, direction: 'down' } })
  expect(run().exercise).toMatchObject({ root: 3, scale: 'minorPentatonic', direction: 'down' })
})

test('a choice of exercises that no longer exist starts over, an empty one stays empty', () => {
  const store = createStore(memory())
  const ids = () => store.routine('speed')!.items.map(i => i.id)
  const standard = ids()
  store.data.chosen.speed = ['gallop', 'gallop-bar']
  expect(ids()).toEqual(standard)
  store.data.chosen.speed = ['gallop', 'run']
  expect(ids()).toEqual(['run'])
  for (const id of ids()) store.choose('speed', id, false)
  expect(ids()).toEqual([])
})

test('deleting your own exercise leaves nothing of it in the ready-made routines', () => {
  const store = createStore(memory())
  store.saveExercise({ id: 'own', name: 'Mine', updatedAt: '', notes: [{ string: 0, fret: 5, ticks: 6 }] })
  store.choose('warm-up', 'own', true)
  store.setTempo('warm-up', { bpm: 90 })
  store.deleteExercise('own')
  expect(JSON.stringify(store.data)).not.toContain('own"')
  expect(store.routine('warm-up')!.items.map(i => i.bpm)).toEqual([90, 90, 90])
})

test('an import brings the ready-made routines and settings along', () => {
  const [from, to] = [createStore(memory()), createStore(memory())]
  from.choose('warm-up', 'open-strings', true)
  from.setTempo('warm-up', { bpm: 90 })
  from.updateSettings({ maxFret: 24 })
  to.saveRoutine({ id: 'r1', name: 'Kept', updatedAt: '', items: [] })
  to.setTempo('speed', { bpm: 100 })
  expect(to.importJson(from.exportJson())).toBe(true)
  expect(to.routine('warm-up')).toEqual(from.routine('warm-up'))
  expect(to.routine('speed')).toEqual(from.routine('speed'))
  expect(to.data.settings.maxFret).toBe(24)
  expect(to.routine('r1')?.name).toBe('Kept')
})

test('an exercise added while the tempos differ has the last one set for all', () => {
  const store = createStore(memory())
  store.setTempo('warm-up', { bpm: 120 })
  store.choose('warm-up', 'drill-4321', true)
  store.choose('warm-up', 'drill-4321', false)
  store.setTempo('warm-up', { bpm: 90 })
  store.updateItem('warm-up', { ...store.routine('warm-up')!.items[0], bpm: 70 })
  store.choose('warm-up', 'drill-1324', true)
  expect(store.routine('warm-up')!.items.map(i => i.bpm)).toEqual([70, 90, 90, 90])
})

test('a new exercise in your own routine matches the others', () => {
  const store = createStore(memory())
  const { id } = store.copyRoutine('learn-a-scale')
  store.setKey(id, { root: 9, scale: 'minor' })
  store.setTempo(id, { bpm: 100, speedUp: true })
  const spider = { kind: 'spider', startFret: 5, subdivision: 'eighths' } as const
  store.addItem(id, store.routine('learn-a-scale')!.items[0].exercise)
  store.addItem(id, spider)
  const added = store.routine(id)!.items.slice(-2)
  expect(added.map(i => [i.bpm, !!i.climb])).toEqual([[100, true], [100, true]])
  expect(added.map(i => i.exercise)).toMatchObject([{ root: 9, scale: 'minor' }, spider])
  store.saveRoutine({ id: 'r1', name: 'Empty', updatedAt: '', items: [] })
  expect(store.addItem('r1', spider)).toMatchObject({ bpm: 60, climb: null })
})

test('the key survives taking out every scale', () => {
  const store = createStore(memory())
  const keys = (id: string) => store.routine(id)!.items.flatMap(({ exercise: e }) => (e.kind === 'scale' ? [[e.root, e.scale]] : []))
  store.setKey('learn-a-scale', { root: 9, scale: 'minor' })
  for (const { id } of store.routine('learn-a-scale')!.items) store.choose('learn-a-scale', id, false)
  expect(store.routine('learn-a-scale')!.items).toEqual([])
  store.choose('learn-a-scale', 'fullBox-thirds', true)
  expect(keys('learn-a-scale')).toEqual([[9, 'minor']])
  store.choose('warm-up', 'scale', true)
  store.setKey('warm-up', { root: 2, scale: 'dorian' })
  store.choose('warm-up', 'arpeggio', true)
  expect(keys('warm-up')).toEqual([[2, 'dorian'], [2, 'dorian']])
})

test('the scale in the warm-up can have another range and pattern', () => {
  const store = createStore(memory())
  store.choose('warm-up', 'scale', true)
  const item = store.routine('warm-up')!.items.at(-1)!
  if (item.exercise.kind !== 'scale') throw new Error('expected a scale')
  store.updateItem('warm-up', { ...item, exercise: { ...item.exercise, range: 'twoOctaves', pattern: 'thirds' } })
  expect(store.routine('warm-up')!.items.at(-1)!.exercise).toMatchObject({ range: 'twoOctaves', pattern: 'thirds' })
})

test('a ready-made scale exercise keeps its range and pattern', () => {
  const store = createStore(memory())
  const [item] = store.routine('learn-a-scale')!.items
  if (item.exercise.kind !== 'scale') throw new Error('expected a scale')
  store.updateItem('learn-a-scale', { ...item, exercise: { ...item.exercise, range: 'twoOctaves', pattern: 'fourths', direction: 'up' } })
  expect(store.routine('learn-a-scale')!.items[0].exercise).toMatchObject({ range: 'oneOctave', pattern: 'straight', direction: 'up' })
})

test('Key drops a saved fingering that does not fit the new root', () => {
  const store = createStore(memory())
  store.saveFingering({ ...fingering, notes: [{ string: 0, offset: 0, finger: 1 }, { string: 0, offset: 17, finger: 4 }] })
  const [item] = store.routine('key')!.items
  store.updateItem('key', { ...item, exercise: { ...item.exercise, fingeringId: 'f1' } as typeof item.exercise })
  store.setKey('key', { root: 0, scale: 'minor' })
  expect(store.routine('key')!.items[0].exercise).toMatchObject({ root: 0, scale: 'major' })
  expect(store.routine('key')!.items[0].exercise).not.toHaveProperty('fingeringId')
})

test('Key plays major and minor from one note, whatever changes', () => {
  const storage = memory()
  const store = createStore(storage)
  const scales = () => createStore(storage).routine('key')!.items.map(({ exercise: e }) => e.kind === 'scale' && [e.root, e.scale, e.range])
  const inKey = (root: number) => [[root, 'major', 'oneOctave'], [root, 'minor', 'oneOctave']]
  expect(scales()).toEqual(inKey(7))
  store.setKey('key', { root: 9, scale: 'minor' })
  expect(scales()).toEqual(inKey(9))
  store.choose('key', 'minor-oneOctave', false)
  store.setKey('key', { root: 0 })
  store.choose('key', 'minor-oneOctave', true)
  expect(scales()).toEqual(inKey(0))
  store.choose('key', 'major-fullBox', true)
  expect(scales()[1]).toEqual([0, 'major', 'fullBox'])
  expect(store.copyRoutine('key').items.map(i => i.exercise)).toMatchObject(scales().map(e => ({ scale: e && e[1] })))
})

test('settings are saved', () => {
  const storage = memory()
  createStore(storage).updateSettings({ maxFret: 24 })
  expect(createStore(storage).data.settings).toMatchObject({ maxFret: 24, noteVolume: 0.7 })
})

test('unreadable data is set aside', () => {
  const storage = memory({ fourfret: '{broken' })
  const store = createStore(storage)
  expect(storage.items['fourfret-broken']).toBe('{broken')
  expect(store.data.routines).toEqual([])
  expect(store.notice).toBe('Your saved data couldn’t be read, so Fourfret started fresh.')
})

test('export and import', () => {
  const store = createStore(memory())
  store.copyRoutine('warm-up')
  const file = store.exportJson()
  const other = createStore(memory())
  expect(other.importJson(file)).toBe(true)
  expect(other.data.routines).toEqual(store.data.routines)
  const before = other.exportJson()
  expect(other.importJson('not a file')).toBe(false)
  expect(other.exportJson()).toBe(before)
})

const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError') } }
const blocked = { getItem: () => { throw new Error('SecurityError') }, setItem: () => { throw new Error('SecurityError') } }
test.each([['missing', null], ['full', full], ['blocked', blocked]])('works in memory when storage is %s', (_, storage) => {
  const store = createStore(storage)
  const copy = store.copyRoutine('warm-up')
  expect(store.routine(copy.id)).toBeDefined()
  expect(store.notice).toBe('Changes can’t be saved in this browser. Export them to keep them.')
})

test('reloading picks up another tab’s changes', () => {
  const storage = memory()
  const [one, two] = [createStore(storage), createStore(storage)]
  const copy = one.copyRoutine('warm-up')
  two.reload()
  expect(two.routine(copy.id)).toBeDefined()
})

test('reloading keeps changes that could not be saved', () => {
  for (const storage of [full, blocked]) {
    const store = createStore(storage)
    const copy = store.copyRoutine('warm-up')
    store.reload()
    expect(store.routine(copy.id)).toBeDefined()
  }
})

test('remembers the routine played last, falling back to Warm-up', () => {
  const storage = memory()
  const store = createStore(storage)
  expect(store.lastRoutine?.id).toBe('warm-up')
  store.saveRoutine({ id: 'r1', name: 'Mine', updatedAt: '', items: [BUILTINS[0].items[0]] })
  store.played('r1')
  expect(store.lastRoutine?.id).toBe('r1')
  expect(createStore(storage).lastRoutine?.id).toBe('r1')
  store.saveRoutine({ ...store.routine('r1')!, items: [] })
  expect(store.lastRoutine?.id).toBe('warm-up')
  store.deleteRoutine('r1')
  expect(store.lastRoutine?.id).toBe('warm-up')
  for (const { id } of store.routine('warm-up')!.items) store.choose('warm-up', id, false)
  expect(store.lastRoutine).toBeUndefined()
})

test('playing the same routine again saves nothing', () => {
  let saves = 0
  const store = createStore({ getItem: () => null, setItem: () => void saves++ })
  store.played('speed')
  store.played('speed')
  expect(saves).toBe(1)
})
