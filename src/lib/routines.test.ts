import { expect, test } from 'vitest'
import { BUILTINS } from './builtins'
import type { Item } from './data'
import { commonClimb, commonKey, commonRhythm, commonTempo, defaultLoops, itemSeconds, lengthText } from './routines'

const drill: Item = {
  id: 'i1', exercise: { kind: 'chromatic', order: [1, 2, 3, 4], startFret: 5, subdivision: 'eighths' },
  loops: 10, bpm: 60, climb: null,
}
const climb = { step: 20, everyLoops: 2, target: 100, lastLoops: 3 }
const seconds = (change: Partial<Item>) => itemSeconds({ ...drill, ...change }, 20, [])

test('how long an exercise takes', () => {
  expect(seconds({})).toBeCloseTo(160)
  expect(seconds({ bpm: 120 })).toBeCloseTo(80)
  expect(seconds({ loops: null })).toBeNull()
  expect(seconds({ climb })).toBeCloseTo(2 * 16 + 2 * 12 + 3 * 9.6)
  expect(seconds({ climb, loops: null, bpm: 120 })).toBeCloseTo(3 * 8)
})

test('ready-made routines are about as long as planned', () => {
  const text = (items: Item[]) => lengthText(items.map(i => itemSeconds(i, 20, [])))
  expect(BUILTINS.map(r => text(r.items))).toEqual(['8 min', '4 min', '6 min'])
  expect(lengthText([10])).toBe('1 min')
  expect(lengthText([10, null])).toBe('Until you stop')
})

test('long loops get fewer repeats', () => {
  expect(defaultLoops(drill.exercise)).toBe(10)
  expect(defaultLoops({ kind: 'spider', startFret: 1, subdivision: 'eighths' })).toBe(20)
})

test('the key a routine shares', () => {
  const [warmUp, learn] = BUILTINS
  expect(commonKey(learn.items)).toEqual({ root: 7, scale: 'major' })
  expect(commonKey([drill])).toBeNull()
  const [first, ...rest] = learn.items
  const inC = { ...first, exercise: { ...first.exercise, root: 0 } as Item['exercise'] }
  expect(commonKey([inC, ...rest, ...warmUp.items])).toEqual({ root: null, scale: 'major' })
  const minor = { ...first, exercise: { ...first.exercise, scale: 'minor' } as Item['exercise'] }
  expect(commonKey([minor, ...rest])).toEqual({ root: 7, scale: null })
})

test('the tempo a routine shares', () => {
  expect(commonTempo([])).toBeNull()
  expect(commonTempo([drill, { ...drill, id: 'i2' }])).toEqual({ bpm: 60, speedUp: false })
  expect(commonTempo([drill, { ...drill, bpm: 80, climb }])).toEqual({ bpm: null, speedUp: null })
})

test('the way of speeding up a routine shares', () => {
  expect(commonClimb([])).toBeNull()
  expect(commonClimb([drill, { ...drill, climb }])).toBeNull()
  expect(commonClimb([{ ...drill, climb }, { ...drill, climb: { ...climb, step: 5 } }])).toEqual({ ...climb, step: null })
})

test('the rhythm a routine shares', () => {
  expect(commonRhythm([drill, drill])).toBe('eighths')
  expect(commonRhythm([drill, ...BUILTINS[2].items])).toBeNull()
})
