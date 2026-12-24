import type { Climb } from '../data'
import { TICKS_PER_BAR, TICKS_PER_BEAT, type TimedNote } from '../music/exercises'

export type PlayEvent =
  | { type: 'click'; time: number; accent: boolean; countIn: boolean }
  | { type: 'note'; time: number; duration: number; index: number }
  | { type: 'tempo'; time: number; bpm: number }
  | { type: 'done'; time: number }

export interface SequencerOptions {
  notes: Pick<TimedNote, 'ticks'>[]
  bpm: number
  climb: Climb | null
  /** How many to play when there is no climb. Null plays until stopped. */
  loops: number | null
  /** Starts with a bar of clicks. */
  countIn: boolean
  startTime: number
}

/** Turns a loop into timed events, one tick at a time. */
export class Sequencer {
  held = false
  private notes: SequencerOptions['notes']
  private bpm: number
  private nextBpm: number | null = null
  private climb: Climb | null
  private time: number
  private loops: number | null
  private tick: number
  private index = 0
  private noteEnd = 0
  private finished = 0
  private done = false

  constructor({ notes, bpm, climb, loops, countIn, startTime }: SequencerOptions) {
    this.notes = notes
    this.bpm = bpm
    this.climb = climb
    this.loops = loops
    this.tick = countIn ? -TICKS_PER_BAR : 0
    this.time = startTime
  }

  /** Takes effect at the next note, or the next beat of the count-in. */
  setBpm(bpm: number) {
    this.nextBpm = bpm
  }

  setClimb(climb: Climb | null) {
    const atTarget = (c: Climb | null) => !!c && this.bpm >= c.target
    if (!climb !== !this.climb || atTarget(climb) !== atTarget(this.climb)) this.finished = 0
    this.climb = climb
  }

  setLoops(loops: number | null) {
    this.loops = loops
  }

  /** The loop being played, counted from the start or, in a climb, from the last tempo change. */
  get loop() {
    return this.done ? this.finished : this.finished + 1
  }

  /** All events from the last call up to, but not including, the given time. */
  advance(until: number): PlayEvent[] {
    const events: PlayEvent[] = []
    while (!this.done && this.time < until) this.step(events)
    return events
  }

  private step(events: PlayEvent[]) {
    const { time } = this
    const countIn = this.tick < 0
    const onBeat = this.tick % TICKS_PER_BEAT === 0
    if (countIn ? onBeat : this.tick === this.noteEnd) this.useNextBpm()

    if (!countIn && this.tick === this.noteEnd) {
      if (this.index === this.notes.length) {
        if (this.finishLoop(events)) {
          this.done = true
          events.push({ type: 'done', time })
          return
        }
        this.index = 0
      }
      const { ticks } = this.notes[this.index]
      events.push({ type: 'note', time, duration: ticks * this.secondsPerTick, index: this.index })
      this.index++
      this.noteEnd += ticks
    }
    if (onBeat) events.push({ type: 'click', time, accent: this.tick % TICKS_PER_BAR === 0, countIn })
    this.tick++
    this.time += this.secondsPerTick
  }

  private get secondsPerTick() {
    return 60 / this.bpm / TICKS_PER_BEAT
  }

  private useNextBpm() {
    if (this.nextBpm === null) return
    this.bpm = this.nextBpm
    this.nextBpm = null
    if (this.climb) this.finished = 0
  }

  /** Counts the loop, speeds up when it's time, and tells whether it was the last one. */
  private finishLoop(events: PlayEvent[]): boolean {
    if (this.held) return false
    this.finished++
    if (!this.climb) return this.loops !== null && this.finished >= this.loops
    if (this.bpm >= this.climb.target) return this.finished >= this.climb.lastLoops
    if (this.finished < this.climb.everyLoops) return false
    this.finished = 0
    this.bpm = Math.min(this.climb.target, this.bpm + this.climb.step)
    events.push({ type: 'tempo', time: this.time, bpm: this.bpm })
    return false
  }
}
