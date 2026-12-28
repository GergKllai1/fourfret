import { expect, test } from 'vitest'
import { BUILTINS } from './builtins'
import { emptyData, USUAL_CLIMB } from './data'
import { createStore } from './store.svelte'

function memory(initial: Record<string, string> = {}) {
  const items = { ...initial }
  return { items, getItem: (k: string) => items[k] ?? null, setItem: (k: string, v: string) => void (items[k] = v) }
}

test('changes to a built-in item are remembered without touching the original', () => {
  const storage = memory()
  const original = structuredClone(BUILTINS)
  const store = createStore(storage)
  const [item] = store.routine('warm-up')!.items
  store.updateItem('warm-up', { ...item, bpm: 80 })
  expect(createStore(storage).routine('warm-up')!.items[0].bpm).toBe(80)
  expect(BUILTINS).toEqual(original)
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
    store.routine(id)!.items.flatMap(({ exercise: e }) => (e.kind === 'scale' ? [[e.root, e.scale, e.range]] : []))
  store.setKey('learn-a-scale', { root: 0 })
  store.setKey('learn-a-scale', { scale: 'minorPentatonic' })
  const ranges = ['oneOctave', 'fullBox', 'twoOctaves', 'wholeNeck']
  expect(scales('learn-a-scale')).toEqual(ranges.map(r => [0, 'minorPentatonic', r]))
  expect(scales('speed').map(s => s[0])).toEqual([4, 4])
})

test('choosing the warm-up exercises', () => {
  const storage = memory()
  const store = createStore(storage)
  const ids = () => createStore(storage).routine('warm-up')!.items.map(i => i.id)
  const start = store.routine('warm-up')!.items.map(i => i.id)
  expect(start).toEqual(['drill-1234', 'zigzag', 'spider'])
  store.choose('warm-up', 'open-strings', true)
  store.choose('warm-up', 'zigzag', false)
  expect(ids()).toEqual(['drill-1234', 'spider', 'open-strings'])
  store.updateItem('warm-up', { ...store.routine('warm-up')!.items[1], loops: 5 })
  store.choose('warm-up', 'spider', false)
  store.choose('warm-up', 'spider', true)
  expect(store.routine('warm-up')!.items[2].loops).toBe(5)
})

test('exercises stay in the order they are put in', () => {
  const storage = memory()
  const store = createStore(storage)
  const ids = () => createStore(storage).routine('warm-up')!.items.map(i => i.id)
  store.move('warm-up', 0, 2)
  expect(ids()).toEqual(['zigzag', 'spider', 'drill-1234'])
  store.move('warm-up', 1, 0)
  store.setTempo('warm-up', { bpm: 90 })
  store.choose('warm-up', 'open-strings', true)
  expect(ids()).toEqual(['spider', 'zigzag', 'drill-1234', 'open-strings'])
  store.choose('warm-up', 'zigzag', false)
  expect(ids()).toEqual(['spider', 'drill-1234', 'open-strings'])
  expect(store.choices('warm-up').map(c => c.item.id).slice(0, 3)).toEqual(['open-strings', 'string-crossing', 'drill-1234'])
})

test('choosing the exercises of Scales, in the key it has', () => {
  const storage = memory()
  const store = createStore(storage)
  const scales = () =>
    createStore(storage).routine('learn-a-scale')!.items.flatMap(({ id, exercise: e }) => (e.kind === 'scale' ? [[id, e.root, e.scale]] : []))
  expect(store.choices('learn-a-scale')).toHaveLength(18)
  expect(store.choices('learn-a-scale').at(-1)).toMatchObject({ chosen: true, item: { id: 'whole-neck', loops: 2 } })
  store.setKey('learn-a-scale', { root: 4, scale: 'phrygian' })
  expect(store.choices('learn-a-scale').every(c => c.item.exercise.kind === 'scale' && c.item.exercise.root === 4)).toBe(true)
  store.choose('learn-a-scale', 'oneOctave-fourths', true)
  expect(scales()).toEqual(['one-octave', 'whole-position', 'two-octaves', 'whole-neck', 'oneOctave-fourths'].map(id => [id, 4, 'phrygian']))
  store.setKey('learn-a-scale', { root: 0, scale: 'dorian' })
  store.choose('learn-a-scale', 'thirds', true)
  expect(scales().at(-1)).toEqual(['thirds', 0, 'dorian'])
  expect(store.routine('warm-up')!.items).toHaveLength(3)
})

test('speeding up always ends faster than it starts', () => {
  const storage = memory()
  const store = createStore(storage)
  const plans = (id: string) => store.routine(id)!.items.map(i => [i.bpm, i.climb?.target])
  store.setTempo('warm-up', { target: 80 })
  store.setTempo('warm-up', { bpm: 100 })
  expect(plans('warm-up')).toEqual(Array(3).fill([100, 110]))
  expect(store.choices('warm-up').every(c => c.item.climb!.target > c.item.bpm)).toBe(true)
  store.setTempo('learn-a-scale', { bpm: 125 })
  store.setTempo('learn-a-scale', { speedUp: true })
  expect(plans('learn-a-scale')).toEqual(Array(4).fill([125, 130]))
  store.setTempo('warm-up', { bpm: 200 })
  expect(plans('warm-up')).toEqual(Array(3).fill([200, 200]))
})

test('one tempo and target for the whole routine', () => {
  const store = createStore(memory())
  const tempos = (id: string) => store.routine(id)!.items.map(i => [i.bpm, i.climb?.target])
  store.setTempo('warm-up', { bpm: 90 })
  store.setTempo('warm-up', { target: 120 })
  expect(tempos('warm-up')).toEqual(Array(3).fill([90, 120]))
  store.choose('warm-up', 'drill-1324', true)
  expect(tempos('warm-up')).toEqual(Array(4).fill([90, 120]))
  const [first] = store.routine('warm-up')!.items
  store.updateItem('warm-up', { ...first, climb: { ...first.climb!, target: 200 } })
  store.setTempo('warm-up', { speedUp: true })
  expect(store.routine('warm-up')!.items[0].climb!.target).toBe(200)
  store.setTempo('warm-up', { speedUp: false })
  expect(tempos('warm-up')).toEqual(Array(4).fill([90, undefined]))
  store.setTempo('learn-a-scale', { target: 120 })
  expect(tempos('learn-a-scale')).toEqual(Array(4).fill([60, undefined]))
})

test('one way of speeding up and one number of loops for the whole routine', () => {
  const storage = memory()
  const store = createStore(storage)
  const plans = (id: string) => createStore(storage).routine(id)!.items.map(i => [i.climb?.step, i.climb?.everyLoops, i.loops])
  store.setTempo('speed', { step: 10 })
  store.setTempo('speed', { everyLoops: 4 })
  expect(plans('speed')).toEqual([[10, 4, 5], [10, 4, 10]])
  store.choose('speed', 'run', true)
  expect(plans('speed').at(-1)!.slice(0, 2)).toEqual([10, 1])
  store.setTempo('learn-a-scale', { loops: 20 })
  expect(plans('learn-a-scale')).toEqual(Array(4).fill([undefined, undefined, 20]))
  store.setTempo('learn-a-scale', { loops: 0 })
  expect(plans('learn-a-scale')).toEqual(Array(4).fill([undefined, undefined, null]))
})

test('an exercise added later keeps its own number of loops', () => {
  const store = createStore(memory())
  store.choose('warm-up', 'spider', false)
  store.setTempo('warm-up', { loops: 40 })
  store.setTempo('warm-up', { step: 10 })
  store.setTempo('warm-up', { everyLoops: 8 })
  store.choose('warm-up', 'spider', true)
  expect(store.routine('warm-up')!.items.find(i => i.id === 'spider')).toMatchObject({ loops: 20, climb: { step: 10, everyLoops: 4 } })
})

test('the warm-up speeds up from 60 to 100, with more loops of the short spider at each tempo', () => {
  const store = createStore(memory())
  const plan = () =>
    Object.fromEntries(store.routine('warm-up')!.items.map(i => [i.id, [i.bpm, i.climb?.everyLoops, i.climb?.target]]))
  const usual = { 'drill-1234': [60, 1, 100], zigzag: [60, 1, 100], spider: [60, 4, 100] }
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

test('one rhythm for all of Speed, also for exercises added later', () => {
  const storage = memory()
  const store = createStore(storage)
  const rhythms = () => createStore(storage).routine('speed')!.items.map(({ exercise: e }) => e.kind !== 'custom' && e.subdivision)
  expect(rhythms()).toEqual(Array(2).fill('gallop'))
  store.setRhythm('speed', 'triplets')
  store.choose('speed', 'finger-drill', true)
  expect(rhythms()).toEqual(Array(3).fill('triplets'))
})

test('a change to one exercise in speed leaves the others alone', () => {
  const store = createStore(memory())
  const scales = () =>
    store.routine('speed')!.items.flatMap(({ exercise: e }) => (e.kind === 'scale' ? [[e.root, e.scale, e.subdivision]] : []))
  const [first, second] = store.routine('speed')!.items
  store.updateItem('speed', { ...first, bpm: 90 })
  expect(store.routine('speed')!.items[0].bpm).toBe(90)
  expect(store.routine('speed')!.items[1]).toEqual(second)
  store.setKey('speed', { root: 9, scale: 'major' })
  expect(scales()).toEqual(Array(2).fill([9, 'major', 'gallop']))
  store.choose('speed', 'run', true)
  expect(scales()).toEqual(Array(3).fill([9, 'major', 'gallop']))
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

test('the whole neck stays short when Scales speeds up or plays more loops', () => {
  const added = (tempo: Parameters<ReturnType<typeof createStore>['setTempo']>[1]) => {
    const store = createStore(memory())
    store.choose('learn-a-scale', 'whole-neck', false)
    store.setTempo('learn-a-scale', tempo)
    store.choose('learn-a-scale', 'whole-neck', true)
    return store.routine('learn-a-scale')!.items.at(-1)
  }
  expect(added({ loops: 20 })).toMatchObject({ id: 'whole-neck', loops: 2, climb: null })
  expect(added({ speedUp: true })).toMatchObject({ id: 'whole-neck', climb: { step: 5, everyLoops: 1, target: 100 } })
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

test('settings are saved', () => {
  const storage = memory()
  createStore(storage).updateSettings({ maxFret: 24 })
  expect(createStore(storage).data.settings).toMatchObject({ maxFret: 24, noteVolume: 0.7 })
})

test('unreadable data is set aside', () => {
  const storage = memory({ fourfret: '{broken' })
  const store = createStore(storage)
  expect(storage.items['fourfret-broken']).toBe('{broken')
  expect(store.data).toEqual(emptyData())
  expect(store.notice).toBe('Your saved data couldn’t be read, so Fourfret started fresh.')
})

const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError') } }
const blocked = { getItem: () => { throw new Error('SecurityError') }, setItem: () => { throw new Error('SecurityError') } }
test.each([['missing', null], ['full', full], ['blocked', blocked]])('works in memory when storage is %s', (_, storage) => {
  const store = createStore(storage)
  store.setTempo('warm-up', { bpm: 90 })
  expect(store.routine('warm-up')!.items[0].bpm).toBe(90)
  expect(store.notice).toBe('Changes can’t be saved in this browser.')
})

test('reloading picks up another tab’s changes', () => {
  const storage = memory()
  const [one, two] = [createStore(storage), createStore(storage)]
  one.setTempo('warm-up', { bpm: 90 })
  two.reload()
  expect(two.routine('warm-up')!.items[0].bpm).toBe(90)
})

test('reloading keeps changes that could not be saved', () => {
  for (const storage of [full, blocked]) {
    const store = createStore(storage)
    store.setTempo('warm-up', { bpm: 90 })
    store.reload()
    expect(store.routine('warm-up')!.items[0].bpm).toBe(90)
  }
})

test('what was made in earlier versions stays saved', () => {
  const made = {
    routines: [{ id: 'r1', name: 'Mine', updatedAt: '2026-12-22T10:00:00.000Z', items: [] }],
    exercises: [{ id: 'c1', name: 'My tab', updatedAt: '2026-12-22T10:00:00.000Z', notes: [{ string: 0, fret: 5, ticks: 6 }] }],
    fingerings: [{ id: 'f1', name: 'My G' }],
  }
  const storage = memory({ fourfret: JSON.stringify({ ...emptyData(), ...made, chosen: { 'warm-up': ['spider', 'c1'] } }) })
  const store = createStore(storage)
  expect(store.notice).toBeNull()
  expect(store.routine('warm-up')!.items.map(i => i.id)).toEqual(['spider'])
  store.setTempo('warm-up', { bpm: 90 })
  expect(JSON.parse(storage.items.fourfret)).toMatchObject(made)
})

test('of an exercise changed in an earlier version, only what can still be changed is kept', () => {
  const [scale] = createStore(memory()).routine('learn-a-scale')!.items
  const [gallop] = createStore(memory()).routine('speed')!.items
  const climb = { step: 10, everyLoops: 8, target: 140, lastLoops: 16 }
  const changed = { root: 0, scale: 'dorian', route: 'threePerString', direction: 'down', stay: 'bar', fingeringId: 'f1', subdivision: 'triplets' }
  const lastUsed = {
    'learn-a-scale/one-octave': { loops: 40, bpm: 80, climb, exercise: { ...scale.exercise, ...changed } },
    'speed/bar-each': { climb: null, exercise: { ...gallop.exercise, ...changed } },
  }
  const store = createStore(memory({ fourfret: JSON.stringify({ ...emptyData(), lastUsed }) }))
  expect(store.routine('learn-a-scale')!.items[0]).toEqual({
    ...scale, loops: 40, bpm: 80, climb: { ...climb, lastLoops: USUAL_CLIMB.lastLoops }, exercise: { ...scale.exercise, root: 0, scale: 'dorian' },
  })
  expect(store.routine('speed')!.items[0]).toEqual({
    ...gallop, climb: null, exercise: { ...gallop.exercise, root: 0, scale: 'dorian', subdivision: 'triplets' },
  })
})
