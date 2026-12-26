import { expect, test } from 'vitest'
import { SCALES, stepNames } from './scales'

test('the steps of a scale, up to the octave', () => {
  expect(stepNames('major')).toEqual(['whole', 'whole', 'half', 'whole', 'whole', 'whole', 'half'])
  expect(stepNames('minorPentatonic')).toEqual(['1½', 'whole', 'whole', '1½', 'whole'])
  for (const { id, intervals } of SCALES) expect(stepNames(id).filter(Boolean)).toHaveLength(intervals.length)
})
