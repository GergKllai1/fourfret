import { expect, test } from 'vitest'
import { buildLoop, type Subdivision } from './exercises'
import { notate, paginate } from './notation'

const beams = (...ticks: number[]) => notate(ticks.map(t => ({ ticks: t }))).map(m => m.beams)
const open = (subdivision: Subdivision) => notate(buildLoop({ kind: 'openStrings', subdivision }, 20, []).notes)

test('beams join the notes of one beat', () => {
  expect(beams(6, 6, 6, 6)).toEqual([[1], [0], [1], [0]])
  expect(beams(3, 3, 3, 3, 3)).toEqual([[1, 1], [1, 1], [1, 1], [0, 0], [0.35, 0.35]])
  expect(beams(6, 3, 3)).toEqual([[1], [1, 1], [0, 0]])
  expect(beams(3, 3, 6)).toEqual([[1, 1], [1, 0], [0]])
  expect(beams(3, 6, 3)).toEqual([[1, 0.35], [1], [0, -0.35]])
  expect(beams(12, 6, 12)).toEqual([[], [0.35], []])
})

test('a rest breaks the beam', () =>
  expect(notate([{ ticks: 3 }, { ticks: 3, rest: true }, { ticks: 6 }]).map(m => [m.beams, m.stem])).toEqual([
    [[0.35, 0.35], 1], [[], 0], [[0.35], 1],
  ]))

test('long notes, dots and triplets', () => {
  const marks = notate([48, 24, 18, 6, 4, 4, 4].map(ticks => ({ ticks })))
  expect(marks.map(m => m.stem)).toEqual([0, 0.5, 1, 1, 1, 1, 1])
  expect(marks.map(m => m.dotted)).toEqual([false, false, true, false, false, false, false])
  expect(marks.map(m => m.triplet)).toEqual([false, false, false, false, false, true, false])
  expect(notate([4, 4, 40].map(ticks => ({ ticks }))).map(m => m.triplet)).toEqual([false, true, false])
  expect(marks.map(m => m.endsBar)).toEqual([true, false, false, true, false, false, false])
})

test('pages turn on a beat', () => {
  expect(paginate(open('sixteenths'), 9)).toEqual([0, 8, 16, 24, 32, 40, 48, 56])
  expect(paginate(open('gallop'), 9)).toEqual([0, 6, 12, 18, 24, 30, 36, 42])
  expect(paginate(open('eighths'), 9)).toEqual([0, 8, 16, 24])
  expect(paginate(open('eighths'), 40)).toEqual([0])
  expect(paginate(open('sixteenths'), 3)).toHaveLength(16)
  expect(paginate(notate([{ ticks: 48 }, { ticks: 48 }, { ticks: 48 }]), 2)).toEqual([0, 2])
})
