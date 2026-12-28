import { expect, test } from 'vitest'
import { formula, SCALES, scaleById, stepNames, type ScaleId } from './scales'

test('the steps of a scale, up to the octave', () => {
  expect(stepNames('major')).toEqual(['1', '1', '½', '1', '1', '1', '½'])
  expect(stepNames('minorPentatonic')).toEqual(['1½', '1', '1', '1½', '1'])
  for (const { id, intervals } of SCALES) expect(stepNames(id).filter(Boolean)).toHaveLength(intervals.length)
})

test('each note compared to the major scale', () => {
  expect(formula('major')).toEqual(['1', '2', '3', '4', '5', '6', '7'])
  expect(formula('dorian')).toEqual(['1', '2', '♭3', '4', '5', '6', '♭7'])
  expect(formula('lydian')).toEqual(['1', '2', '3', '♯4', '5', '6', '7'])
  expect(formula('blues')).toEqual(['1', '♭3', '4', '♭5', '5', '♭7'])
  expect(formula('locrian')).toEqual(['1', '♭2', '♭3', '4', '♭5', '♭6', '♭7'])
})

test.each<[ScaleId, number, ScaleId]>([
  ['minor', 3, 'major'],
  ['majorPentatonic', -3, 'minorPentatonic'],
  ['dorian', -2, 'major'],
  ['phrygian', -4, 'major'],
  ['lydian', -5, 'major'],
  ['mixolydian', 5, 'major'],
  ['locrian', 1, 'major'],
])('%s has the same notes %i frets away in %s, as its page says', (scale, frets, other) => {
  const moved = scaleById(other).intervals.map(step => (step + frets + 12) % 12)
  expect(moved.sort((a, b) => a - b)).toEqual(scaleById(scale).intervals)
})
