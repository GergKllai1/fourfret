import { afterEach, expect, test, vi } from 'vitest'
import { closest, loadRecordings, playRecording, soundStart } from './recordings'

const at = (midi: number) => ({ midi, buffer: {} as AudioBuffer, start: 0 })

test.each([[28, 28], [27, 28], [32, 36], [36, 36], [39, 39], [67, 39]])('note %i is played from recording %i', (midi, recording) =>
  expect(closest([at(28), at(36), at(39)], midi).midi).toBe(recording))

test('skips the silence some browsers leave at the start', () => {
  expect(soundStart(new Float32Array([0, 0.001, -0.002, 0.3, 0.5]), 10)).toBeCloseTo(0.3)
  expect(soundStart(new Float32Array([0.4, 0.5]), 10)).toBe(0)
  expect(soundStart(new Float32Array(4), 10)).toBe(0)
})

afterEach(() => vi.unstubAllGlobals())

const decoding = {
  decodeAudioData: async () => ({ sampleRate: 10, getChannelData: () => new Float32Array([0, 0, 0.5]) }),
} as unknown as BaseAudioContext

test('loads recordings named by MIDI note', async () => {
  vi.stubGlobal('fetch', async () => new Response(new ArrayBuffer(1)))
  const [recording] = await loadRecordings(decoding, { '../assets/x/40.mp3': '/40.mp3' })
  expect(recording).toMatchObject({ midi: 40, start: 0.2 })
})

test('fails when a recording cannot be downloaded', async () => {
  vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }))
  await expect(loadRecordings(decoding, { '../assets/x/40.mp3': '/40.mp3' })).rejects.toThrow('404 for /40.mp3')
})

test('shifts the closest recording to the note and fades it out at the end', () => {
  const ramp = vi.fn()
  const source = { buffer: null, playbackRate: { value: 1 }, connect: (to: unknown) => to, start: vi.fn(), stop: vi.fn() }
  const gain = { gain: { setValueAtTime() {}, linearRampToValueAtTime: ramp }, connect() {} }
  const ctx = { createBufferSource: () => source, createGain: () => gain } as unknown as BaseAudioContext
  playRecording(ctx, {} as AudioNode, [{ midi: 40, buffer: {} as AudioBuffer, start: 0.2 }], 52, 1, 2)
  expect(source.playbackRate.value).toBe(2)
  expect(source.start).toHaveBeenCalledWith(1, 0.2)
  expect(source.stop).toHaveBeenCalledWith(3.05)
  expect(ramp).toHaveBeenCalledWith(0, 3.025)
})
