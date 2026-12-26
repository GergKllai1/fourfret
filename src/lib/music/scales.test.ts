import { expect, test } from 'vitest'
import { SCALES, stepNames } from './scales'

test('the steps of a scale, up to the octave', () => {
  expect(stepNames('major')).toEqual(['1', '1', '½', '1', '1', '1', '½'])
  expect(stepNames('minorPentatonic')).toEqual(['1½', '1', '1', '1½', '1'])
  for (const { id, intervals } of SCALES) expect(stepNames(id).filter(Boolean)).toHaveLength(intervals.length)
})
