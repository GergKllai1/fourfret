import { expect, test } from 'vitest'
import { moveNote, shiftBefore, toFingering } from './adjust'
import { buildRoute, type RouteChoice } from './routes'
import { isInScale } from './scales'

const choice: RouteChoice = { root: 7, scale: 'major', range: 'twoOctaves', route: 'standard' }
const n = buildRoute(choice, 20)!.notes

test('knows which spots are in the scale', () => {
  expect(isInScale(7, 'major', 0, 3)).toBe(true)
  expect(isInScale(7, 'major', 1, 6)).toBe(false)
})

test('rejects notes outside the scale', () => expect(moveNote(n, 4, { string: 1, fret: 6 }, choice)).toBeNull())

test('moves only the chosen note', () => {
  const before = structuredClone(n)
  const m = moveNote(n, 4, { string: 0, fret: 10 }, choice)!
  expect(m[4]).toEqual({ string: 0, fret: 10, finger: 1 })
  expect(m.filter((_, i) => i !== 4)).toEqual(n.filter((_, i) => i !== 4))
  expect(n).toEqual(before)
})

test('keeps the hand position when it can', () =>
  expect(moveNote(n, 5, { string: 1, fret: 7 }, choice)![5].finger).toBe(3))

test('the first note takes its hand position from the second', () =>
  expect(moveNote(n, 0, { string: 0, fret: 7 }, choice)![0].finger).toBe(3))

test('after an open string the finger is the index', () => {
  const open = moveNote(n, 4, { string: 2, fret: 0 }, choice)!
  expect(open[4].finger).toBe(0)
  expect(moveNote(open, 5, { string: 1, fret: 7 }, choice)![5].finger).toBe(1)
})

test('warns about a big shift', () => {
  expect(shiftBefore(moveNote(n, 4, { string: 3, fret: 2 }, choice)!, 4)).toBe(6)
  expect(shiftBefore(n, 4)).toBeNull()
  expect(shiftBefore(n, 0)).toBeNull()
})

test('an open string is never a big shift', () => {
  const open = moveNote(n, 4, { string: 2, fret: 0 }, choice)!
  expect(shiftBefore(open, 4)).toBeNull()
  expect(shiftBefore(open, 5)).toBeNull()
})

test('a saved fingering builds back to the same notes', () => {
  const f = toFingering(n, { rootString: 0, rootFret: 3 }, choice, 'Mine')
  expect(f).toMatchObject({ name: 'Mine', scale: 'major', range: 'twoOctaves', route: 'standard' })
  expect(buildRoute(choice, 20, f)!.notes).toEqual(n)
  expect(toFingering(n, { rootString: 0, rootFret: 3 }, choice, 'Mine', 'same-id').id).toBe('same-id')
})
