import { afterEach, expect, test, vi } from 'vitest'
import type { Chord, ChordType } from '../ear/loops'
import { loadBass } from './bass'
import { loadGuitar, playChord, voicing } from './guitar'

afterEach(() => vi.unstubAllGlobals())

test.each<[string, Chord, number[]]>([
  ['E major', { root: 4, type: 'major' }, [40, 47, 52, 56, 59, 64]],
  ['A minor', { root: 9, type: 'minor' }, [45, 52, 57, 60, 64]],
  ['E seventh', { root: 4, type: 'seventh' }, [40, 47, 50, 56, 59, 64]],
  ['D♯ power', { root: 3, type: 'power' }, [51]],
])('voices %s', (_, chord, notes) => expect(voicing(chord)).toEqual(notes))

test('every chord has its root lowest and stays in the range of the recordings', () => {
  for (const type of ['major', 'minor', 'seventh', 'power'] satisfies ChordType[]) {
    for (let root = 0; root < 12; root++) {
      const notes = voicing({ root, type })
      expect(notes[0] % 12).toBe(root)
      expect(Math.min(...notes)).toBeGreaterThanOrEqual(40)
      expect(Math.max(...notes)).toBeLessThanOrEqual(70)
    }
  }
})

test('loads the recordings of each instrument', async () => {
  vi.stubGlobal('fetch', async () => new Response(new ArrayBuffer(1)))
  const ctx = {
    decodeAudioData: async () => ({ sampleRate: 10, getChannelData: () => new Float32Array(1) }),
  } as unknown as BaseAudioContext
  const midi = (recordings: { midi: number }[]) => recordings.map(r => r.midi).sort((a, b) => a - b)
  const { clean, power } = await loadGuitar(ctx)
  expect(midi(clean)).toEqual([40, 45, 48, 50, 52, 55, 59, 61, 64, 67])
  expect(midi(power)).toEqual([41, 43, 45, 47, 49, 51])
  expect(await loadBass(ctx)).not.toHaveLength(0)
})

test.each([['power', 'power', 1], ['major', 'clean', 6]] as const)('plays a %s chord on the %s guitar', (type, sound, count) => {
  const source = { buffer: null, playbackRate: { value: 1 }, connect: (to: unknown) => to, start: vi.fn(), stop() {} }
  const gain = { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} }
  const ctx = { createBufferSource: () => source, createGain: () => gain } as unknown as BaseAudioContext
  const recording = (name: string) => ({ midi: 40, buffer: name as unknown as AudioBuffer, start: 0 })
  const guitar = { clean: [recording('clean')], power: [recording('power')] }
  playChord(ctx, {} as AudioNode, guitar, { root: 4, type }, 0, 1)
  expect(source.buffer).toBe(sound)
  expect(source.start).toHaveBeenCalledTimes(count)
})
