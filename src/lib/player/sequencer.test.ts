import { expect, test } from 'vitest'
import type { Climb } from '../data'
import type { TimedNote } from '../music/exercises'
import { Sequencer, type PlayEvent } from './sequencer'

const notes = (count: number, ticks = 6): TimedNote[] =>
  Array.from({ length: count }, (_, fret) => ({ string: 0, fret, finger: 1, ticks }))
const start = (options: Partial<ConstructorParameters<typeof Sequencer>[0]> = {}) =>
  new Sequencer({ notes: notes(8), bpm: 60, climb: null, loops: null, countIn: true, startTime: 0, ...options })
const of = <T extends PlayEvent['type']>(events: PlayEvent[], type: T) =>
  events.filter((e): e is Extract<PlayEvent, { type: T }> => e.type === type)
const round = (events: PlayEvent[]) => events.map(e => ({ ...e, time: Math.round(e.time * 1e6) / 1e6 }))

test('counts in one bar, then plays', () => {
  const events = round(start().advance(4.9))
  expect(events.slice(0, 4)).toEqual(
    [0, 1, 2, 3].map(time => ({ type: 'click', time, accent: time === 0, countIn: true })),
  )
  const played = of(events, 'note')
  expect(played.map(e => [e.time, e.index])).toEqual([[4, 0], [4.5, 1]])
  expect(played[0].duration).toBeCloseTo(0.5)
  expect(of(events, 'click')[4]).toEqual({ type: 'click', time: 4, accent: true, countIn: false })
})

test('without a count-in the first note plays at once', () => {
  const events = round(start({ countIn: false }).advance(0.9))
  expect(of(events, 'note').map(e => [e.time, e.index])).toEqual([[0, 0], [0.5, 1]])
  expect(of(events, 'click')).toEqual([{ type: 'click', time: 0, accent: true, countIn: false }])
})

test('small steps give the same events as one large step', () => {
  const climb: Climb = { step: 20, everyLoops: 1, target: 100, lastLoops: 2 }
  const [one, many] = [start({ climb }), start({ climb })]
  const steps = Array.from({ length: 400 }, (_, i) => many.advance((i + 1) / 10)).flat()
  expect(steps).toEqual(one.advance(40))
  expect(steps.at(-1)!.type).toBe('done')
})

test('climbs every other loop and stops at the target', () => {
  const events = start({ climb: { step: 5, everyLoops: 2, target: 68, lastLoops: 2 } }).advance(100)
  expect(of(events, 'tempo').map(e => e.bpm)).toEqual([65, 68])
  const loopStarts = of(events, 'note').filter(e => e.index === 0).map(e => e.time)
  expect(of(events, 'tempo').map(e => loopStarts.indexOf(e.time))).toEqual([2, 4])
})

test('a tempo above the target never climbs', () => {
  const events = start({ bpm: 120, climb: { step: 5, everyLoops: 1, target: 100, lastLoops: 2 } }).advance(30)
  expect(of(events, 'tempo')).toEqual([])
})

test('held loops do not climb or count', () => {
  const s = start({ climb: { step: 5, everyLoops: 2, target: 100, lastLoops: 2 } })
  s.held = true
  expect(of(s.advance(15.9), 'tempo')).toEqual([])
  s.held = false
  expect(of(s.advance(19.9), 'tempo')).toEqual([])
  expect(of(s.advance(20.5), 'tempo')).toHaveLength(1)
})

test('turning the climb off stops it', () => {
  const s = start({ climb: { step: 5, everyLoops: 1, target: 100, lastLoops: 2 } })
  s.setClimb(null)
  expect(of(s.advance(30), 'tempo')).toEqual([])
})

test('a new tempo starts at the next note', () => {
  const s = start()
  s.advance(4.2)
  s.setBpm(120)
  const played = of(round(s.advance(5.1)), 'note')
  expect(played.map(e => e.time)).toEqual([4.5, 4.75, 5])
})

test('a tempo changed by hand is the base for the next climb', () => {
  const s = start({ climb: { step: 5, everyLoops: 1, target: 100, lastLoops: 2 } })
  s.advance(4.2)
  s.setBpm(80)
  expect(of(s.advance(8), 'tempo')[0].bpm).toBe(85)
})

test('a tempo changed during the count-in starts at the next beat', () => {
  const s = start()
  s.advance(0.5)
  s.setBpm(120)
  expect(round(s.advance(2.6)).map(e => e.time)).toEqual([1, 1.5, 2, 2.5, 2.5])
})

test('ends after the chosen number of loops', () => {
  const s = start({ loops: 2 })
  const events = round(s.advance(100))
  expect(s.loop).toBe(2)
  expect(events.at(-1)).toEqual({ type: 'done', time: 12 })
  expect(of(events, 'note')).toHaveLength(16)
})

test('without a number of loops it plays on', () => expect(of(start().advance(1000), 'done')).toEqual([]))

test('a speed-up ends after the last loops at the target', () => {
  const events = start({ loops: 1, climb: { step: 5, everyLoops: 2, target: 65, lastLoops: 3 } }).advance(200)
  expect(of(events, 'note').filter(e => e.index === 0)).toHaveLength(5)
  expect(events.at(-1)!.type).toBe('done')
})

test('a speed-up that starts at its target plays only the last loops', () => {
  const events = start({ bpm: 120, climb: { step: 5, everyLoops: 1, target: 100, lastLoops: 2 } }).advance(200)
  expect(of(events, 'note')).toHaveLength(16)
})

test('holding a speed-up keeps it from ending', () => {
  const s = start({ bpm: 100, climb: { step: 5, everyLoops: 1, target: 100, lastLoops: 1 } })
  s.held = true
  expect(of(s.advance(60), 'done')).toEqual([])
  s.held = false
  expect(of(s.advance(70), 'done')).toHaveLength(1)
})

test('counts loops, and keeps counting when the tempo or the number changes', () => {
  const s = start({ loops: 20 })
  s.advance(4.2)
  expect(s.loop).toBe(1)
  s.advance(8.2)
  s.setBpm(120)
  s.advance(8.6)
  expect(s.loop).toBe(2)
  s.setLoops(2)
  expect(of(s.advance(60), 'done')).toHaveLength(1)
})

test('changing the mode starts the count again', () => {
  const s = start({ loops: 20 })
  s.advance(12.2)
  expect(s.loop).toBe(3)
  s.setClimb({ step: 5, everyLoops: 2, target: 100, lastLoops: 2 })
  expect(s.loop).toBe(1)
})

test('nothing follows the end', () => {
  const s = start({ loops: 1 })
  s.advance(100)
  expect(s.advance(200)).toEqual([])
})

test('the accent follows the bar when loops do not', () => {
  const clicks = of(start({ notes: notes(32, 4) }).advance(40), 'click')
  clicks.forEach((c, i) => expect(c.accent).toBe(i % 4 === 0))
})
