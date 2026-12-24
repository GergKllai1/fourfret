import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Chord } from '../ear/loops'
import { buildLoop } from '../music/exercises'
import type { Guitar } from './guitar'
import { createPlayer } from './player.svelte'
import type { Recording } from './recordings'

const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} })
const node = () => ({
  connect: (to: unknown) => to, disconnect() {}, start() {}, stop() {}, type: '', gain: param(), frequency: param(),
})

class FakeContext {
  state = 'suspended'
  currentTime = 0
  outputLatency = 0
  destination = {}
  onstatechange: (() => void) | null = null
  createGain = node
  createOscillator = node
  createBufferSource = () => ({ ...node(), playbackRate: param() })
  change(state: string) {
    this.state = state
    this.onstatechange?.()
  }
  async resume() {
    this.change('running')
  }
}

const loop = buildLoop({ kind: 'spider', startFret: 1, subdivision: 'eighths' }, 20, [])
const options = { bpm: 60, climb: null, loops: 15, countIn: true, onDone: () => {} }
let contexts: FakeContext[]
let frame: () => void

const BASS: Recording[] = [{ midi: 28, buffer: {} as AudioBuffer, start: 0 }]
const GUITAR: Guitar = { clean: BASS, power: BASS }
const chords = { chords: [{ root: 9, type: 'minor' }, { root: 4, type: 'major' }] } satisfies { chords: Chord[] }
const setup = (load = async () => BASS, loadChords = async () => GUITAR) =>
  createPlayer(() => {
    contexts.push(new FakeContext())
    return contexts.at(-1) as unknown as AudioContext
  }, load, loadChords)
const runTo = (time: number) => {
  while (contexts.at(-1)!.currentTime < time) {
    contexts.at(-1)!.currentTime += 0.025
    vi.advanceTimersByTime(25)
    frame()
  }
}

beforeEach(() => {
  contexts = []
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => ((frame = f), 1))
  vi.stubGlobal('cancelAnimationFrame', () => (frame = () => {}))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('waits for the bass before counting in', async () => {
  let loaded = (_: Recording[]) => {}
  const player = setup(() => new Promise(resolve => (loaded = resolve)))
  const starting = player.play(loop, options)
  await vi.advanceTimersByTimeAsync(1000)
  expect(player).toMatchObject({ playing: true, countIn: 1 })
  expect(vi.getTimerCount()).toBe(0)
  loaded(BASS)
  await starting
  expect(vi.getTimerCount()).toBe(1)
})

test('tries again after the bass could not be loaded', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(BASS)
  const player = setup(load)
  await player.play(loop, options)
  expect(player).toMatchObject({ playing: false, failed: true })
  await player.play(loop, options)
  expect(player).toMatchObject({ playing: true, failed: false })
  player.stop()
  await player.play(loop, options)
  expect(load).toHaveBeenCalledTimes(2)
})

test('shows the count-in, then the note that is sounding', async () => {
  const player = setup()
  await player.play(loop, options)
  runTo(0.5)
  expect(player).toMatchObject({ playing: true, countIn: 1, index: 0 })
  runTo(3.5)
  expect(player).toMatchObject({ playing: true, countIn: 4, index: 0 })
  runTo(4.8)
  expect(player).toMatchObject({ playing: true, countIn: 0, index: 1, loop: 1 })
  runTo(8.2)
  expect(player.loop).toBe(2)
  player.stop()
  expect(player).toMatchObject({ playing: false, index: 0 })
})

test('without a count-in it never shows one', async () => {
  const player = setup()
  const starting = player.play(loop, { ...options, countIn: false })
  expect(player).toMatchObject({ playing: true, countIn: 0 })
  await starting
  runTo(0.8)
  expect(player).toMatchObject({ playing: true, countIn: 0, index: 1 })
})

test('a rest makes no sound', async () => {
  const player = setup()
  const own = buildLoop({ kind: 'custom', id: 'c', name: 'x', notes: [{ string: 0, fret: 5, ticks: 12 }] }, 20, [])
  await player.play(own, { ...options, loops: 1 })
  const sources = vi.spyOn(contexts[0], 'createBufferSource')
  runTo(7.5)
  expect(own.notes).toHaveLength(2)
  expect(sources).toHaveBeenCalledTimes(1)
})

test('calls back when the loops are done', async () => {
  const player = setup()
  const onDone = vi.fn()
  await player.play(loop, { ...options, onDone })
  runTo(63)
  expect(onDone).not.toHaveBeenCalled()
  runTo(69)
  expect(onDone).toHaveBeenCalledOnce()
  expect(player.playing).toBe(false)
})

test('shows a climb when it is heard', async () => {
  const player = setup()
  await player.play(loop, { ...options, climb: { step: 5, everyLoops: 1, target: 100, lastLoops: 2 } })
  runTo(8)
  expect(player.bpm).toBe(60)
  runTo(8.3)
  expect(player.bpm).toBe(65)
})

test.each(['interrupted', 'suspended'])('stops when the sound is %s, and plays again', async state => {
  const player = setup()
  await player.play(loop, options)
  contexts[0].change(state)
  expect(player.playing).toBe(false)
  await player.play(loop, options)
  expect(player.playing).toBe(true)
  expect(contexts).toHaveLength(1)
})

test('makes a new context when the old one was closed', async () => {
  const player = setup()
  await player.play(loop, options)
  contexts[0].change('closed')
  await player.play(loop, options)
  expect(player.playing).toBe(true)
  expect(contexts).toHaveLength(2)
})

test('stopping while the sound is still starting stays stopped', async () => {
  const player = setup()
  const starting = player.play(loop, options)
  player.stop()
  await starting
  expect(player.playing).toBe(false)
  expect(vi.getTimerCount()).toBe(0)
})

test('reports a sound that cannot start', async () => {
  const player = setup()
  await player.play(loop, options)
  player.stop()
  contexts[0].state = 'suspended'
  contexts[0].resume = () => Promise.reject(new Error('NotAllowedError'))
  await player.play(loop, options)
  expect(player).toMatchObject({ playing: false, failed: true })
})

test('plays a strummed chord each bar without loading the bass', async () => {
  const load = vi.fn(async () => BASS)
  const player = setup(load)
  await player.play(chords, { ...options, countIn: false, loops: null })
  runTo(0.5)
  expect(player.index).toBe(0)
  const sources = vi.spyOn(contexts[0], 'createBufferSource')
  runTo(4.3)
  expect(player.index).toBe(1)
  // E major has six strings.
  expect(sources).toHaveBeenCalledTimes(6)
  expect(load).not.toHaveBeenCalled()
})

test('the strings of a chord start one after another and end together', async () => {
  const player = setup()
  const starts: number[] = []
  const stops: number[] = []
  const starting = player.play(chords, { ...options, countIn: false })
  contexts[0].createBufferSource = () => ({
    ...node(), playbackRate: param(), start: (t = 0) => starts.push(t), stop: (t = 0) => stops.push(t),
  })
  await starting
  runTo(0.1)
  expect(starts).toHaveLength(5)
  starts.forEach((time, i) => expect(time).toBeCloseTo(0.1 + i * 0.022))
  stops.forEach(time => expect(time).toBeCloseTo(4.15))
})

test('tries again after the guitar could not be loaded, and the bass still plays', async () => {
  const loadChords = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(GUITAR)
  const player = setup(undefined, loadChords)
  await player.play(chords, options)
  expect(player).toMatchObject({ playing: false, failed: true })
  await player.play(loop, options)
  expect(player).toMatchObject({ playing: true, failed: false })
  await player.play(chords, options)
  await player.play(chords, options)
  expect(player).toMatchObject({ playing: true, failed: false })
  expect(loadChords).toHaveBeenCalledTimes(2)
})

test('a chord loop replaces a playing bass loop', async () => {
  const player = setup()
  await player.play(loop, options)
  await player.play(chords, options)
  expect(vi.getTimerCount()).toBe(1)
})

test('getting ready loads only the bass', async () => {
  const load = vi.fn(async () => BASS)
  const loadChords = vi.fn(async () => GUITAR)
  setup(load, loadChords).prepare()
  expect(load).toHaveBeenCalledOnce()
  expect(loadChords).not.toHaveBeenCalled()
})

test('a metronome counts the beats without loading an instrument, and stays at the target', async () => {
  const load = vi.fn(async () => BASS)
  const loadChords = vi.fn(async () => GUITAR)
  const player = setup(load, loadChords)
  const climb = { step: 60, everyLoops: 1, target: 120, lastLoops: Infinity }
  await player.play({ beats: 4 }, { bpm: 60, climb, loops: null, countIn: false, onDone: () => {} })
  runTo(3.2)
  expect(player).toMatchObject({ bpm: 60, index: 3, loop: 1 })
  runTo(4.2)
  expect(player).toMatchObject({ bpm: 120, index: 0 })
  runTo(60)
  expect(player).toMatchObject({ playing: true, bpm: 120 })
  expect(load).not.toHaveBeenCalled()
  expect(loadChords).not.toHaveBeenCalled()
})

test('raising the target after reaching it starts counting again', async () => {
  const player = setup()
  const climb = { step: 5, everyLoops: 4, target: 60, lastLoops: Infinity }
  await player.play({ beats: 4 }, { bpm: 60, climb, loops: null, countIn: false, onDone: () => {} })
  runTo(41)
  expect(player.loop).toBe(11)
  player.setClimb({ ...climb, target: 100 })
  runTo(42)
  expect(player).toMatchObject({ bpm: 60, loop: 1 })
  runTo(52)
  expect(player.bpm).toBe(60)
  runTo(58)
  expect(player.bpm).toBe(65)
})

/** Keeps what each new sound was told to do, and the volumes. */
function sounds(context: FakeContext) {
  const played: { rate: number; start: number; stop: number }[] = []
  const gains: ReturnType<typeof node>[] = []
  context.createGain = () => (gains.push(node()), gains.at(-1)!)
  context.createBufferSource = () => {
    const sound = { rate: 0, start: -1, stop: -1 }
    played.push(sound)
    const playbackRate = param()
    return {
      ...node(),
      playbackRate,
      start: (t = 0) => ((sound.start = t), (sound.rate = playbackRate.value)),
      stop: (t = 0) => (sound.stop = t),
    }
  }
  return { played, gains }
}

test('plucks one note of the neck at the notes volume', async () => {
  const player = setup()
  player.setVolumes(0.4, 0.9)
  const plucking = player.pluck(1, 3)
  const { played, gains } = sounds(contexts[0])
  await plucking
  expect(played).toEqual([{ rate: 2 ** (8 / 12), start: 0, stop: 1.55 }])
  expect(gains[0].gain.value).toBe(0.4)
  expect(player.playing).toBe(false)
})

test('plucks only the last of the notes asked for while the bass was loading', async () => {
  let loaded = (_: Recording[]) => {}
  const player = setup(() => new Promise(resolve => (loaded = resolve)))
  const plucking = [player.pluck(0, 0), player.pluck(3, 2)]
  const { played } = sounds(contexts[0])
  loaded(BASS)
  await Promise.all(plucking)
  expect(played).toMatchObject([{ rate: 2 ** (17 / 12) }])
})

test('a pluck that cannot load the bass stays quiet', async () => {
  const player = setup(() => Promise.reject(new Error('offline')))
  await expect(player.pluck(0, 0)).resolves.toBeUndefined()
  expect(player).toMatchObject({ playing: false, failed: false })
})

test('stopping drops a pluck that has not sounded yet', async () => {
  const player = setup()
  const plucking = player.pluck(0, 0)
  const { played } = sounds(contexts[0])
  player.stop()
  await plucking
  expect(played).toEqual([])
})
