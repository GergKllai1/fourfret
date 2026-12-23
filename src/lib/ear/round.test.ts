import { expect, test } from 'vitest'
import type { Chord } from './loops'
import { LOOPS_PER_ROUND, Round } from './round.svelte'

const first = () => 0
const draws = (...values: number[]) => () => values.shift()!
const answers = (round: Round): Chord[] => {
  const { chords, homes } = round.question
  return round.level === 'hard' ? [homes[0], ...chords] : chords
}
const fill = (round: Round, chords: Chord[] = answers(round)) => {
  chords.forEach((chord, i) => {
    round.select(i)
    round.pick(chord)
  })
}
const wrong = (chord: Chord): Chord => ({ root: (chord.root + 1) % 12, type: chord.type })
const states = (round: Round) => round.slots.map(s => s.state)

test.each([['easy', 4], ['hard', 5]] as const)('%s has %i slots for a four-chord loop', (level, count) => {
  const round = new Round('pop', level, first)
  expect(round.slots).toHaveLength(count)
  expect(states(round)).toEqual(Array(count).fill('open'))
  expect(round.selected).toBe(0)
})

test('right on the first check', () => {
  const round = new Round('pop', 'easy', first)
  fill(round)
  expect(round.full).toBe(true)
  expect(round.solved).toBe(false)
  round.check()
  round.check()
  expect(round.solved).toBe(true)
  expect(round.firstTry).toBe(1)
})

test('right on the second check does not count', () => {
  const round = new Round('pop', 'easy', first)
  const right = answers(round)
  fill(round, [right[0], wrong(right[1]), right[2], wrong(right[3])])
  round.check()
  expect(states(round)).toEqual(['right', 'wrong', 'right', 'wrong'])
  expect(round.selected).toBe(1)

  round.select(0)
  round.pick(wrong(right[0]))
  expect(round.slots[0]).toEqual({ answer: right[0], state: 'right' })
  expect(round.selected).toBe(0)

  round.select(1)
  round.pick(right[1])
  expect(round.slots[1].state).toBe('open')
  expect(round.selected).toBe(3)
  round.pick(right[3])
  expect(round.selected).toBe(3)

  round.check()
  expect(round.solved).toBe(true)
  expect(round.firstTry).toBe(0)
})

test('picking moves to the next empty slot, wrapping around', () => {
  const round = new Round('pop', 'easy', first)
  const [chord] = answers(round)
  round.select(2)
  round.pick(chord)
  expect(round.selected).toBe(3)
  round.pick(chord)
  expect(round.selected).toBe(0)
})

test('check with an empty slot does nothing', () => {
  const round = new Round('pop', 'easy', first)
  round.pick(answers(round)[0])
  round.check()
  expect(round.full).toBe(false)
  expect(states(round)).toEqual(['open', 'open', 'open', 'open'])
  expect(round.selected).toBe(1)
  fill(round)
  round.check()
  expect(round.firstTry).toBe(1)
})

test('Hard accepts both homes', () => {
  for (const home of [0, 1]) {
    const round = new Round('pop', 'hard', draws(5.5 / 8, 7.5 / 12))
    expect(round.question.id).toBe('pop:Em C G D (Em)')
    fill(round, [round.question.homes[home], ...round.question.chords])
    round.check()
    expect(round.solved).toBe(true)
  }
})

test('G is not G7', () => {
  const round = new Round('blues', 'hard', draws(0, 7.5 / 12))
  fill(round, [{ root: 7, type: 'major' }, ...round.question.chords])
  round.check()
  expect(round.slots[0].state).toBe('wrong')
})

test('showing the answer solves without counting, also when some were right', () => {
  const round = new Round('pop', 'hard', first)
  const right = answers(round)
  fill(round, [right[0], right[1], wrong(right[2]), right[3], right[4]])
  round.check()
  round.showAnswer()
  expect(states(round)).toEqual(['right', 'right', 'shown', 'right', 'right'])
  expect(round.slots.map(s => s.answer)).toEqual(right)
  expect(round.solved).toBe(true)
  round.pick(wrong(right[2]))
  expect(round.slots[2].answer).toEqual(right[2])
  round.check()
  expect(round.firstTry).toBe(0)
})

test('showing the answer before any check does not count', () => {
  const round = new Round('pop', 'easy', first)
  round.showAnswer()
  round.check()
  expect(states(round)).toEqual(['shown', 'shown', 'shown', 'shown'])
  expect(round.firstTry).toBe(0)
})

test('five loops to a round', () => {
  const round = new Round('pop', 'easy', first)
  for (let number = 1; number <= LOOPS_PER_ROUND; number++) {
    expect(round.number).toBe(number)
    expect(round.finished).toBe(false)
    const { id } = round.question
    fill(round)
    round.check()
    round.next()
    if (number < LOOPS_PER_ROUND) {
      expect(round.question.id).not.toBe(id)
      expect(states(round)).toEqual(['open', 'open', 'open', 'open'])
      expect(round.selected).toBe(0)
    }
  }
  expect(round.finished).toBe(true)
  expect(round.number).toBe(5)
  expect(round.firstTry).toBe(5)
})

test.each([1, LOOPS_PER_ROUND])('restarting after %i loops asks another loop and counts from the start', loops => {
  const round = new Round('pop', 'easy', first)
  for (let i = 0; i < loops; i++) {
    fill(round)
    round.check()
    round.next()
  }
  const { id } = round.question
  round.restart()
  expect(round.question.id).not.toBe(id)
  expect(states(round)).toEqual(['open', 'open', 'open', 'open'])
  expect([round.number, round.firstTry, round.finished]).toEqual([1, 0, false])
})
