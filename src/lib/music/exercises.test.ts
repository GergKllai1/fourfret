import { expect, test } from 'vitest'
import { availablePatterns, buildLoop, changeScale, exerciseTitle, type Exercise, type Loop } from './exercises'
import type { Fingering, Range } from './routes'
import { OPEN_STRINGS, SCALES } from './scales'

type ScaleExercise = Extract<Exercise, { kind: 'scale' }>
const g: ScaleExercise = {
  kind: 'scale', root: 7, scale: 'major', range: 'oneOctave', route: 'standard',
  pattern: 'straight', direction: 'upDown', subdivision: 'eighths',
}
const pos = (l: Loop) => l.notes.map(n => `${n.string}:${n.fret}`).join(' ')
const ticks = (l: Loop) => l.notes.reduce((sum, n) => sum + n.ticks, 0)

test('up and back plays the top twice, so the way back starts on the second bar', () => {
  const l = buildLoop(g, 20, [])
  expect(pos(l)).toBe('0:3 0:5 1:2 1:3 1:5 2:2 2:4 2:5 2:5 2:4 2:2 1:5 1:3 1:2 0:5 0:3')
  expect(l.notes.map(n => n.ticks)).toEqual(Array(16).fill(6))
  expect(l.shape).toHaveLength(8)
})

test('thirds', () =>
  expect(pos(buildLoop({ ...g, pattern: 'thirds', direction: 'up' }, 20, []))).toBe(
    '0:3 1:2 0:5 1:3 1:2 1:5 1:3 2:2 1:5 2:4 2:2 2:5',
  ))

test('groups of four', () =>
  expect(pos(buildLoop({ ...g, pattern: 'groupsOf4', direction: 'up' }, 20, [])).split(' ').slice(0, 8).join(' ')).toBe(
    '0:3 0:5 1:2 1:3 0:5 1:2 1:3 1:5',
  ))

test('two-octave arpeggio', () =>
  expect(pos(buildLoop({ ...g, range: 'twoOctaves', pattern: 'arpeggio', direction: 'up' }, 20, []))).toBe(
    '0:3 0:7 1:5 1:9 1:10 2:9 3:7 3:11 3:12',
  ))

test('down is up reversed', () => {
  for (const pattern of ['straight', 'thirds', 'fourths', 'groupsOf3', 'groupsOf4', 'arpeggio'] as const) {
    const up = pos(buildLoop({ ...g, pattern, direction: 'up' }, 20, []))
    const down = pos(buildLoop({ ...g, pattern, direction: 'down' }, 20, []))
    expect(down).toBe(up.split(' ').reverse().join(' '))
  }
})

test('scale loops always fill whole bars', () => {
  for (const { id: scale } of SCALES)
    for (const range of ['oneOctave', 'twoOctaves', 'fullBox'] as Range[])
      for (const { id: pattern } of availablePatterns(scale, range))
        for (const direction of ['upDown', 'up', 'down'] as const)
          for (const subdivision of ['quarters', 'eighths', 'triplets', 'sixteenths', 'gallop', 'reverseGallop'] as const)
            for (const stay of [undefined, 'beat', 'bar'] as const) {
            const l = buildLoop({ ...g, scale, range, pattern, direction, subdivision, stay }, 20, [])
            expect(ticks(l) % 48).toBe(0)
            expect(l.notes.length).toBeGreaterThan(3)
          }
})

test('chromatic is 32 notes, reversed on the way back and ending on a beat', () => {
  const l = buildLoop({ kind: 'chromatic', order: [1, 3, 2, 4], startFret: 5, subdivision: 'triplets' }, 20, [])
  expect(l.notes.slice(0, 4).map(n => n.fret)).toEqual([5, 7, 6, 8])
  expect(l.notes.slice(16, 20)).toEqual(
    [8, 6, 7, 5].map((fret, i) => ({ string: 3, fret, finger: [4, 2, 3, 1][i], ticks: 4 })),
  )
  expect(ticks(l)).toBe(132)
  expect(l.shape).toHaveLength(16)
})

test('4th notes last a beat each', () =>
  expect(buildLoop({ kind: 'stringCrossing', subdivision: 'quarters' }, 20, []).notes.map(n => n.ticks)).toEqual(Array(8).fill(12)))

const lengths = (l: { notes: { ticks: number }[] }) => l.notes.map(n => n.ticks)

test('a gallop is one 8th and two 16ths on every beat', () => {
  const open = buildLoop({ kind: 'openStrings', subdivision: 'gallop' }, 20, [])
  expect(lengths(open)).toEqual(Array(16).fill([6, 3, 3]).flat())
  expect(open.notes.map(n => n.string)).toEqual([0, 1, 2, 3].flatMap(s => Array(12).fill(s)))
  expect(lengths(buildLoop({ kind: 'openStrings', subdivision: 'reverseGallop' }, 20, [])).slice(0, 3)).toEqual([3, 3, 6])
})

test('every loop ends on a beat', () => {
  for (const subdivision of ['quarters', 'eighths', 'triplets', 'sixteenths', 'gallop', 'reverseGallop'] as const) {
    const exercises: Exercise[] = [
      { kind: 'spider', startFret: 5, subdivision }, { kind: 'stringCrossing', subdivision },
      { kind: 'chromatic', order: [1, 2, 3, 4], startFret: 5, subdivision },
    ]
    for (const exercise of exercises) expect(ticks(buildLoop(exercise, 20, [])) % 12).toBe(0)
  }
})

test('staying on each note repeats it in the rhythm', () => {
  const beat = buildLoop({ ...g, subdivision: 'gallop', stay: 'beat' }, 20, [])
  expect(pos(beat).split(' ').slice(0, 7)).toEqual(['0:3', '0:3', '0:3', '0:5', '0:5', '0:5', '1:2'])
  expect(lengths(beat)).toEqual(Array(16).fill([6, 3, 3]).flat())
  const bar = buildLoop({ ...g, subdivision: 'sixteenths', stay: 'bar' }, 20, [])
  expect(ticks(bar)).toBe(14 * 48)
  expect(bar.notes.slice(0, 17).map(n => n.fret)).toEqual([...Array(16).fill(3), 5])
  expect(buildLoop({ kind: 'spider', startFret: 5, subdivision: 'gallop', stay: 'beat' }, 20, []).notes).toHaveLength(24)
  expect(ticks(buildLoop({ kind: 'stringCrossing', subdivision: 'gallop', stay: 'beat' }, 20, []))).toBe(8 * 12)
})

test('the title tells the rhythm and how long to stay', () => {
  expect(exerciseTitle({ ...g, subdivision: 'gallop', stay: 'bar' })).toEqual({
    title: 'G major, gallop, one bar each', about: 'One octave up and back, one bar on each note.',
  })
  expect(exerciseTitle({ kind: 'openStrings', subdivision: 'sixteenths' }).title).toBe('Open strings, 16ths')
  expect(exerciseTitle({ ...g, pattern: 'fourths', subdivision: 'quarters' }).title).toBe('G major in fourths, 4th notes')
})

test('finger exercises stay on the neck', () => {
  const l = buildLoop({ kind: 'chromatic', order: [1, 2, 3, 4], startFret: 19, subdivision: 'eighths' }, 20, [])
  expect(Math.max(...l.notes.map(n => n.fret))).toBe(20)
  expect(l.exercise).toMatchObject({ startFret: 17 })
})

test('spider', () =>
  expect(pos(buildLoop({ kind: 'spider', startFret: 1, subdivision: 'eighths' }, 20, []))).toBe(
    '0:1 1:2 2:3 3:4 3:1 2:2 1:3 0:4',
  ))

test('the zigzag alternates the open string with one finger per fret', () => {
  const l = buildLoop({ kind: 'zigzag', startFret: 1, subdivision: 'eighths' }, 20, [])
  const bar = [0, 2, 1, 3, 2, 4, 3, 2]
  expect(l.notes.map(n => n.fret)).toEqual(Array(8).fill(bar).flat())
  expect(l.notes.map(n => n.finger)).toEqual(Array(8).fill(bar).flat())
  expect(l.notes.map(n => n.string)).toEqual([0, 1, 2, 3, 3, 2, 1, 0].flatMap(s => Array(8).fill(s)))
  expect(l.shape).toHaveLength(20)
})

test('the zigzag stays on the neck', () => {
  const l = buildLoop({ kind: 'zigzag', startFret: 24, subdivision: 'eighths' }, 20, [])
  expect(Math.max(...l.notes.map(n => n.fret))).toBe(20)
  expect(l.exercise).toMatchObject({ startFret: 17 })
})

test('string crossing', () =>
  expect(pos(buildLoop({ kind: 'stringCrossing', subdivision: 'eighths' }, 20, []))).toBe('0:0 1:0 2:0 3:0 3:0 2:0 1:0 0:0'))

test('open strings play one bar each', () => {
  expect(buildLoop({ kind: 'openStrings', subdivision: 'eighths' }, 20, []).notes).toHaveLength(32)
  expect(ticks(buildLoop({ kind: 'openStrings', subdivision: 'triplets' }, 20, []))).toBe(192)
})

test('arpeggio only outside full box', () => {
  const ids = (...args: Parameters<typeof availablePatterns>) => availablePatterns(...args).map(p => p.id)
  expect(ids('major', 'oneOctave')).toContain('arpeggio')
  expect(ids('blues', 'oneOctave')).toContain('arpeggio')
  expect(ids('major', 'fullBox')).not.toContain('arpeggio')
  expect(availablePatterns('minorPentatonic', 'oneOctave').find(p => p.id === 'thirds')!.label).toBe('Skip one')
})

test('an unavailable pattern plays straight', () => {
  const l = buildLoop({ ...g, range: 'fullBox', pattern: 'arpeggio' }, 20, [])
  expect(l.notes).toHaveLength(2 * l.shape.length)
  expect(l.exercise).toMatchObject({ pattern: 'straight' })
})

test('a root that no longer fits moves to the lowest one that does', () => {
  const wide: Fingering = {
    id: 'wide', name: '', updatedAt: '', scale: 'major', range: 'oneOctave', route: 'standard', rootString: 0,
    notes: [{ string: 0, offset: 0, finger: 1 }, { string: 0, offset: 14, finger: 1 }],
  }
  const l = buildLoop({ ...g, root: 3, fingeringId: 'wide' }, 20, [wide])
  expect(l.exercise).toMatchObject({ root: 4, fingeringId: 'wide' })
  expect(l.notes[0].fret).toBe(0)
})

test('a fingering that is missing or fits nowhere gives the standard route', () => {
  const huge: Fingering = {
    id: 'huge', name: '', updatedAt: '', scale: 'major', range: 'oneOctave', route: 'standard', rootString: 0,
    notes: [{ string: 0, offset: 0, finger: 1 }, { string: 0, offset: 24, finger: 1 }],
  }
  for (const fingeringId of ['gone', 'huge']) {
    const l = buildLoop({ ...g, fingeringId }, 20, [huge])
    expect(pos(l)).toBe(pos(buildLoop(g, 20, [])))
    expect(l.exercise).not.toHaveProperty('fingeringId')
  }
})

test('three per string on a scale that lacks it gives the standard route', () =>
  expect(buildLoop({ ...g, scale: 'blues', range: 'twoOctaves', route: 'threePerString' }, 20, []).exercise)
    .toMatchObject({ route: 'standard', root: 7 }))

test.each<[Exercise, string, string]>([
  [g, 'G major', 'One octave up and back.'],
  [{ ...g, range: 'twoOctaves', direction: 'up' }, 'G major, 2 octaves', 'Two octaves, going up.'],
  [{ ...g, pattern: 'thirds' }, 'G major in thirds', 'One octave up and back, skipping every other note.'],
  [{ ...g, pattern: 'arpeggio' }, 'G major arpeggio', 'One octave up and back, only the notes of the chord.'],
  [
    { ...g, scale: 'blues', pattern: 'thirds', range: 'fullBox', direction: 'down' },
    'G blues skipping one, full box',
    'Every scale note in one position, going down, skipping every other note.',
  ],
  [
    { kind: 'chromatic', order: [1, 3, 2, 4], startFret: 5, subdivision: 'eighths' },
    'Finger drill 1-3-2-4',
    'One finger per fret on every string, frets 5 to 8.',
  ],
  [
    { kind: 'spider', startFret: 1, subdivision: 'eighths' },
    'Spider',
    'Each finger on a different string, frets 1 to 4.',
  ],
  [
    { kind: 'zigzag', startFret: 5, subdivision: 'eighths' },
    'Zigzag',
    'Open string, then frets 5 to 8 with one finger each, on every string and back.',
  ],
  [{ kind: 'openStrings', subdivision: 'eighths' }, 'Open strings', 'Alternate two plucking fingers, all notes equally loud.'],
  [
    { kind: 'stringCrossing', subdivision: 'eighths' },
    'String crossing',
    'Alternate fingers going up, then drag one finger back down.',
  ],
])('names and explains %o', (exercise, title, about) => expect(exerciseTitle(exercise)).toEqual({ title, about }))

test('a fingering made for another scale or range is ignored', () => {
  const minor: Fingering = {
    id: 'minor', name: '', updatedAt: '', scale: 'minor', range: 'oneOctave', route: 'standard', rootString: 0,
    notes: [{ string: 0, offset: 0, finger: 1 }, { string: 0, offset: 3, finger: 4 }],
  }
  expect(buildLoop({ ...g, fingeringId: 'minor' }, 20, [minor]).notes).toHaveLength(16)
})

test('changing a scale exercise keeps only settings that still make sense', () => {
  const mine: Fingering = {
    id: 'mine', name: '', updatedAt: '', scale: 'major', range: 'oneOctave', route: 'standard', rootString: 0,
    notes: [{ string: 0, offset: 0, finger: 1 }, { string: 0, offset: 2, finger: 3 }],
  }
  const start = { ...g, pattern: 'arpeggio' as const, fingeringId: 'mine' }
  expect(changeScale(start, { root: 9 }, 20, [mine])).toEqual({ ...start, root: 9 })
  const { fingeringId: _, ...plain } = start
  expect(changeScale(start, { scale: 'blues' }, 20, [mine])).toEqual({ ...plain, scale: 'blues' })
  expect(changeScale(start, { range: 'fullBox' }, 20, [mine])).toEqual({ ...plain, range: 'fullBox', pattern: 'straight' })
  const three = changeScale(g, { range: 'twoOctaves', route: 'threePerString' }, 20, [])
  expect(three.route).toBe('threePerString')
  expect(changeScale(three, { range: 'oneOctave' }, 20, []).route).toBe('standard')
})

test('changing a setting keeps a key that does not fit the neck', () => {
  const start: ScaleExercise = { ...g, root: 3, scale: 'minorPentatonic', range: 'twoOctaves' }
  expect(buildLoop(start, 20, []).exercise).toMatchObject({ root: 4 })
  expect(changeScale(start, { direction: 'down' }, 20, [])).toEqual({ ...start, direction: 'down' })
  expect(changeScale({ ...start, range: 'oneOctave' }, { range: 'twoOctaves' }, 20, [])).toEqual(start)
  expect(changeScale(start, { root: 5 }, 20, [])).toEqual({ ...start, root: 5 })
})

test('a fingering too short for its pattern plays straight', () => {
  const short: Fingering = {
    id: 'short', name: '', updatedAt: '', scale: 'major', range: 'oneOctave', route: 'standard', rootString: 0,
    notes: [{ string: 0, offset: 0, finger: 1 }, { string: 0, offset: 2, finger: 3 }],
  }
  expect(pos(buildLoop({ ...g, pattern: 'thirds', fingeringId: 'short' }, 20, [short]))).toBe('0:3 0:5 0:5 0:3')
})

test('your own exercise plays as written, filled up to a whole bar', () => {
  const own: Exercise = {
    kind: 'custom', id: 'c1', name: 'Mine',
    notes: [
      { string: 0, fret: 5, ticks: 12 },
      { string: 0, fret: 0, ticks: 12, rest: true },
      { string: 1, fret: 7, ticks: 6 },
      { string: 0, fret: 5, ticks: 6 },
    ],
  }
  const { notes, shape } = buildLoop(own, 20, [])
  expect(notes.map(n => [n.fret, n.ticks, !!n.rest])).toEqual([
    [5, 12, false], [0, 12, true], [7, 6, false], [5, 6, false], [0, 12, true],
  ])
  expect(shape.map(n => [n.string, n.fret, n.finger])).toEqual([[0, 5, 1], [1, 7, 3]])
  expect(exerciseTitle(own)).toEqual({ title: 'Mine', about: 'Your own exercise.' })
  expect(exerciseTitle({ ...own, about: 'Slowly.' }).about).toBe('Slowly.')
})

test.each([
  ['minorPentatonic', [0, 3, 7, 12]],
  ['majorPentatonic', [0, 4, 7, 12]],
  ['blues', [0, 3, 7, 12]],
  ['minor', [0, 3, 7, 10, 12]],
] as const)('the %s arpeggio is its chord', (scale, steps) => {
  const { notes } = buildLoop({ ...g, scale, pattern: 'arpeggio', direction: 'up' }, 20, [])
  const pitches = notes.map(n => OPEN_STRINGS[n.string] + n.fret)
  expect(pitches.map(p => p - pitches[0])).toEqual(steps)
})

test('a loop that comes back to its first note on a new bar starts over instead of waiting', () => {
  const loop = buildLoop({ ...g, pattern: 'arpeggio' }, 20, [])
  expect(pos(loop)).toBe('0:3 1:2 1:5 2:4 2:5 2:4 1:5 1:2')
  expect(ticks(loop)).toBe(48)
})
