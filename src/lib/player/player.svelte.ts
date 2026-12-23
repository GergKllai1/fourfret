import type { Climb } from '../data'
import type { Loop } from '../music/exercises'
import { OPEN_STRINGS } from '../music/scales'
import { loadBass, playBass, type BassNote } from './bass'
import { Sequencer, type PlayEvent } from './sequencer'

const TIMER_MS = 25
const LOOK_AHEAD = 0.1

export interface PlayOptions {
  bpm: number
  climb: Climb | null
  loops: number | null
  countIn: boolean
  onDone: () => void
}

const newContext = () => {
  // Without this, iPhones mute web audio when the ring switch is on silent.
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = 'playback'
  return new AudioContext()
}

function playClick(ctx: AudioContext, out: AudioNode, time: number, accent: boolean) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'square'
  osc.frequency.value = accent ? 1600 : 1000
  gain.gain.setValueAtTime(accent ? 0.35 : 0.2, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04)
  osc.connect(gain).connect(out)
  osc.start(time)
  osc.stop(time + 0.05)
}

interface Run {
  sequencer: Sequencer
  queue: PlayEvent[]
  outputs: { notes: GainNode; clicks: GainNode }
  timer: ReturnType<typeof setInterval>
  frame: number
}

export function createPlayer(makeContext: () => AudioContext = newContext, load = loadBass) {
  let playing = $state(false)
  let countIn = $state(0)
  let index = $state(0)
  let loopNumber = $state(1)
  let bpm = $state(60)
  let held = $state(false)
  let failed = $state(false)

  let ctx: AudioContext | null = null
  let bass: Promise<BassNote[]> | null = null
  let run: Run | null = null
  let attempt = 0
  let wakeLock: WakeLockSentinel | null = null
  let volumes = { notes: 0.7, clicks: 0.7 }

  function stop() {
    attempt++
    if (run) {
      clearInterval(run.timer)
      cancelAnimationFrame(run.frame)
      run.outputs.notes.disconnect()
      run.outputs.clicks.disconnect()
      run = null
    }
    void wakeLock?.release().catch(() => {})
    wakeLock = null
    playing = false
    countIn = 0
    index = 0
    loopNumber = 1
    held = false
  }

  async function keepScreenOn(current: number) {
    try {
      const lock = await navigator.wakeLock?.request('screen')
      if (current === attempt) wakeLock = lock ?? null
      else await lock?.release()
    } catch {
      // Refused, for example on low battery. Playing still works.
    }
  }

  /** Call this straight from a tap: browsers only allow sound that starts with one. */
  async function prepare() {
    if (!ctx || ctx.state === 'closed') {
      const created = makeContext()
      created.onstatechange = () => {
        if (run && ctx === created && created.state !== 'running') stop()
      }
      ctx = created
    }
    const context = ctx
    const resumed = context.state === 'running' ? undefined : context.resume()
    bass ??= load(context)
    bass.catch(() => (bass = null))
    const [notes] = await Promise.all([bass, resumed])
    return { context, notes }
  }

  async function play(loop: Loop, options: PlayOptions) {
    stop()
    const current = attempt
    failed = false
    playing = true
    countIn = options.countIn ? 1 : 0
    bpm = options.bpm

    let context: AudioContext
    let notes: BassNote[]
    try {
      ;({ context, notes } = await prepare())
    } catch {
      if (current !== attempt) return
      stop()
      failed = true
      return
    }
    if (current !== attempt) return
    void keepScreenOn(current)

    const output = (volume: number) => {
      const gain = context.createGain()
      gain.gain.value = volume
      gain.connect(context.destination)
      return gain
    }
    const outputs = { notes: output(volumes.notes), clicks: output(volumes.clicks) }
    const firstBeat = context.currentTime + LOOK_AHEAD
    const sequencer = new Sequencer({
      notes: loop.notes,
      bpm,
      climb: options.climb,
      loops: options.loops,
      countIn: options.countIn,
      startTime: firstBeat,
    })
    sequencer.held = held
    const queue: PlayEvent[] = []

    const schedule = () => {
      for (const event of sequencer.advance(context.currentTime + LOOK_AHEAD)) {
        queue.push(event)
        const time = Math.max(event.time, context.currentTime)
        if (event.type === 'click') playClick(context, outputs.clicks, time, event.accent)
        if (event.type === 'note') {
          const { string, fret, rest } = loop.notes[event.index]
          if (rest) continue
          playBass(context, outputs.notes, notes, OPEN_STRINGS[string] + fret, time, event.duration)
        }
      }
    }
    const show = () => {
      const heard = context.currentTime - (context.outputLatency || 0)
      while (queue.length && queue[0].time <= heard) {
        const event = queue.shift()!
        if (event.type === 'note') {
          countIn = 0
          index = event.index
        } else if (event.type === 'click') {
          if (event.countIn && event.time > firstBeat) countIn++
        } else if (event.type === 'tempo') {
          bpm = event.bpm
        } else if (event.type === 'done') {
          stop()
          options.onDone()
          return
        }
      }
      loopNumber = sequencer.loop
      if (run) run.frame = requestAnimationFrame(show)
    }
    run = { sequencer, queue, outputs, timer: setInterval(schedule, TIMER_MS), frame: 0 }
    schedule()
    run.frame = requestAnimationFrame(show)
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && playing) stop()
    })
  }

  return {
    get playing() { return playing },
    /** The beat of the count-in, 1 to 4, or 0 when it is over. */
    get countIn() { return countIn },
    get index() { return index },
    /** Which loop is playing. See `Sequencer.loop`. */
    get loop() { return loopNumber },
    get bpm() { return bpm },
    get held() { return held },
    /** The browser refused to start the sound, or the bass could not be loaded. */
    get failed() { return failed },
    prepare: () => void prepare().catch(() => {}),
    play,
    stop,
    setBpm(value: number) {
      bpm = value
      run?.sequencer.setBpm(value)
    },
    setClimb(climb: Climb | null) {
      run?.sequencer.setClimb(climb)
    },
    setLoops(loops: number | null) {
      run?.sequencer.setLoops(loops)
    },
    setHeld(value: boolean) {
      held = value
      if (run) run.sequencer.held = value
    },
    setVolumes(notes: number, clicks: number) {
      volumes = { notes, clicks }
      if (run) {
        run.outputs.notes.gain.value = notes
        run.outputs.clicks.gain.value = clicks
      }
    },
  }
}

export const player = createPlayer()
