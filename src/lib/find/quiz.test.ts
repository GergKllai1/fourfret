import { expect, test } from 'vitest'
import { pitchClass } from '../music/scales'
import { noteLabel, placeKey, Quiz, type QuizOptions } from './quiz.svelte'

const NATURALS = [0, 2, 4, 5, 7, 9, 11]
const EVERY = Array.from({ length: 12 }, (_, pc) => pc)
const options: QuizOptions = { sharps: false }

/** A quiz asking for this pitch class. */
const asking = (note: number) => new Quiz({ sharps: true }, () => (note + 0.5) / 12)

/** Every place on the neck, split by whether it is the note. */
function neck(quiz: Quiz) {
  const all = [0, 1, 2, 3].flatMap(string => Array.from({ length: 12 }, (_, fret) => ({ string, fret })))
  const right = all.filter(p => pitchClass(p.string, p.fret) === quiz.note)
  return { right, wrong: all.filter(p => !right.includes(p)) }
}

test.each(EVERY)('pitch class %i is once on each string', note => {
  const quiz = asking(note)
  expect(quiz.note).toBe(note)
  expect(quiz.places).toEqual(neck(quiz).right)
  expect(quiz.places.map(p => p.string)).toEqual([0, 1, 2, 3])
})

test('includes open strings', () => expect(asking(4).places).toContainEqual({ string: 0, fret: 0 }))

test.each([
  [false, NATURALS],
  [true, EVERY],
])('with sharps %s asks for its notes, never one twice in a row', (sharps, notes) => {
  let seed = 1
  const quiz = new Quiz({ sharps }, () => (seed = (seed * 48271) % 2147483647) / 2147483647)
  const asked = [quiz.note]
  for (let i = 0; i < 200; i++) {
    quiz.next()
    asked.push(quiz.note)
  }
  expect([...new Set(asked)].sort((a, b) => a - b)).toEqual(notes)
  expect(asked.some((note, i) => note === asked[i - 1])).toBe(false)
})

test('marks right and wrong taps, once each', () => {
  const quiz = new Quiz(options)
  const { right, wrong } = neck(quiz)
  expect(quiz.tap(right[0].string, right[0].fret)).toBe('right')
  expect(quiz.tap(wrong[0].string, wrong[0].fret)).toBe('wrong')
  expect(quiz.found).toBe(1)
  expect(quiz.tap(right[0].string, right[0].fret)).toBeNull()
  expect(quiz.tap(wrong[0].string, wrong[0].fret)).toBeNull()
  expect(quiz.found).toBe(1)
  expect(quiz.marks).toEqual({
    [placeKey(right[0].string, right[0].fret)]: 'right',
    [placeKey(wrong[0].string, wrong[0].fret)]: 'wrong',
  })
  expect(quiz.finished).toBe(false)
})

test('finishes with the last right tap', () => {
  const quiz = new Quiz(options)
  for (const { string, fret } of quiz.places) {
    expect(quiz.finished).toBe(false)
    quiz.tap(string, fret)
  }
  expect(quiz).toMatchObject({ finished: true, found: quiz.places.length })
  const miss = neck(quiz).wrong[0]
  expect(quiz.tap(miss.string, miss.fret)).toBeNull()
})

test('shows the rest, then starts over', () => {
  const quiz = new Quiz(options)
  const [first, ...rest] = quiz.places
  const miss = neck(quiz).wrong[0]
  quiz.tap(first.string, first.fret)
  quiz.tap(miss.string, miss.fret)
  quiz.showRest()
  expect(quiz.marks).toEqual({
    [placeKey(first.string, first.fret)]: 'right',
    [placeKey(miss.string, miss.fret)]: 'wrong',
    ...Object.fromEntries(rest.map(p => [placeKey(p.string, p.fret), 'missed'])),
  })
  expect(quiz).toMatchObject({ finished: true, found: 1 })
  expect(quiz.tap(rest[0].string, rest[0].fret)).toBeNull()

  quiz.next()
  expect(quiz).toMatchObject({ finished: false, found: 0, marks: {} })
})

test('names sharps both ways', () => {
  expect(noteLabel(0)).toBe('C')
  expect(noteLabel(1)).toBe('C♯ / D♭')
  expect(noteLabel(10)).toBe('A♯ / B♭')
})
