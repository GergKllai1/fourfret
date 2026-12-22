import { expect, test } from 'vitest'
import { closest, soundStart } from './bass'

const at = (midi: number) => ({ midi, buffer: {} as AudioBuffer, start: 0 })

test.each([[28, 28], [27, 28], [36, 36], [39, 39], [67, 39]])('note %i is played from recording %i', (midi, recording) =>
  expect(closest([at(28), at(36), at(39)], midi).midi).toBe(recording))

test('skips the silence some browsers leave at the start', () => {
  expect(soundStart(new Float32Array([0, 0.001, -0.002, 0.3, 0.5]), 10)).toBeCloseTo(0.3)
  expect(soundStart(new Float32Array([0.4, 0.5]), 10)).toBe(0)
  expect(soundStart(new Float32Array(4), 10)).toBe(0)
})
