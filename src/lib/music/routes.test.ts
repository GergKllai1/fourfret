import { describe, expect, test } from 'vitest'
import { availableRoots, buildRoute, type Fingering, type FretNote, type Range, type RouteId } from './routes'
import { noteName, noteNames, OPEN_STRINGS, SCALES, type ScaleId } from './scales'

const at = (notes: FretNote[]) => notes.map(n => `${n.string}:${n.fret}/${n.finger}`).join(' ')
const pitch = (n: FretNote) => OPEN_STRINGS[n.string] + n.fret
const build = (root: number, scale: ScaleId, range: Range, route: RouteId = 'standard', maxFret = 20) =>
  buildRoute({ root, scale, range, route }, maxFret)
const [C, E, F, G, A] = [0, 4, 5, 7, 9]

test('G major, one octave is the box', () =>
  expect(at(build(G, 'major', 'oneOctave')!.notes)).toBe('0:3/2 0:5/4 1:2/1 1:3/2 1:5/4 2:2/1 2:4/3 2:5/4'))

test('G major, two octaves', () =>
  expect(at(build(G, 'major', 'twoOctaves')!.notes)).toBe(
    '0:3/1 0:5/1 0:7/3 0:8/4 1:5/1 1:7/1 1:9/3 1:10/4 2:7/1 2:9/3 2:10/4 3:7/1 3:9/1 3:11/3 3:12/4',
  ))

test('G dorian moves the hand back one fret', () =>
  expect(at(build(G, 'dorian', 'oneOctave')!.notes)).toBe('0:3/1 0:5/3 0:6/4 1:3/1 1:5/3 2:2/1 2:3/2 2:5/4'))

test('G major, three per string', () =>
  expect(at(build(G, 'major', 'twoOctaves', 'threePerString')!.notes)).toBe(
    '0:3/1 0:5/2 0:7/4 1:3/1 1:5/2 1:7/4 2:4/1 2:5/2 2:7/4 3:4/1 3:5/2 3:7/4 3:9/1 3:11/3 3:12/4',
  ))

test('an open root is finger 0', () =>
  expect(build(E, 'major', 'twoOctaves')!.notes[0]).toEqual({ string: 0, fret: 0, finger: 0 }))

test('the box never uses open strings', () => {
  expect(build(C, 'major', 'oneOctave')).toMatchObject({ rootString: 1, rootFret: 3 })
  expect(build(E, 'major', 'oneOctave')).toMatchObject({ rootString: 1, rootFret: 7 })
  expect(build(F, 'major', 'oneOctave')).toMatchObject({ rootString: 1, rootFret: 8 })
})

test('the box of a key is in the same place for every scale', () => {
  for (let root = 0; root < 12; root++) {
    const places = SCALES.map(s => build(root, s.id, 'oneOctave')!).map(p => `${p.rootString}:${p.rootFret}`)
    expect(new Set(places).size).toBe(1)
  }
})

test('G minor full box fills the gap with a one-fret stretch', () =>
  expect(build(G, 'minor', 'fullBox')!.notes).toContainEqual({ string: 3, fret: 2, finger: 1 }))

test('a route that does not fit the neck is null, and its root is not offered', () => {
  expect(build(3, 'major', 'twoOctaves', 'standard', 19)).toBeNull()
  expect(availableRoots({ scale: 'major', range: 'twoOctaves', route: 'standard' }, 19)).not.toContain(3)
  expect(availableRoots({ scale: 'major', range: 'twoOctaves', route: 'standard' }, 20)).toHaveLength(12)
})

test('three per string needs a seven-note scale', () => {
  expect(build(G, 'blues', 'twoOctaves', 'threePerString')).toBeNull()
  expect(build(G, 'major', 'oneOctave', 'threePerString')).toBeNull()
})

describe('fingerings', () => {
  const fingering: Fingering = {
    id: 'f', name: 'Mine', updatedAt: '', scale: 'major', range: 'oneOctave', route: 'standard', rootString: 0,
    notes: [{ string: 0, offset: 0, finger: 2 }, { string: 1, offset: -3, finger: 0 }],
  }
  const choice = { scale: 'major', range: 'oneOctave', route: 'standard' } as const

  test('follow the root, and an open string becomes a fretted note', () => {
    expect(at(buildRoute({ ...choice, root: G }, 20, fingering)!.notes)).toBe('0:3/2 1:0/0')
    expect(at(buildRoute({ ...choice, root: A }, 20, fingering)!.notes)).toBe('0:5/2 1:2/1')
  })

  test('move up an octave when they would fall off the nut', () =>
    expect(buildRoute({ ...choice, root: F }, 20, fingering)).toMatchObject({ rootFret: 13 }))
})

describe.each(SCALES.map(s => s.id))('%s', scale => {
  const intervals = SCALES.find(s => s.id === scale)!.intervals
  const ranges: [Range, RouteId, number][] = [['oneOctave', 'standard', 1], ['twoOctaves', 'standard', 2]]
  if (intervals.length === 7) ranges.push(['twoOctaves', 'threePerString', 2])

  test.each(ranges)('%s %s plays the scale root to root on the neck', (range, route, octaves) => {
    const steps = Array.from({ length: octaves }, (_, o) => intervals.map(i => i + 12 * o)).flat().concat(12 * octaves)
    const roots = availableRoots({ scale, range, route }, 20)
    expect(roots.length).toBeGreaterThan(9)
    for (const root of roots) {
      const { notes } = build(root, scale, range, route)!
      expect(pitch(notes[0]) % 12).toBe(root)
      expect(notes.map(n => pitch(n) - pitch(notes[0]))).toEqual(steps)
      expect(notes.every(n => n.fret >= 0 && n.fret <= 20 && (n.fret === 0) === (n.finger === 0))).toBe(true)
    }
  })

  test.each(['oneOctave', 'twoOctaves'] as const)('%s never shifts more than three frets', range => {
    const hand = build(G, scale, range)!.notes.map(n => n.fret - n.finger + 1)
    expect(Math.max(...hand.slice(1).map((p, i) => Math.abs(p - hand[i])))).toBeLessThanOrEqual(3)
  })

  test('full box has every scale note in its span, once', () => {
    for (const root of availableRoots({ scale, range: 'fullBox', route: 'standard' }, 20)) {
      const got = build(root, scale, 'fullBox')!.notes.map(pitch)
      const all = Array.from({ length: got.at(-1)! - got[0] + 1 }, (_, i) => got[0] + i)
      expect(got).toEqual(all.filter(p => intervals.includes((p - root + 120) % 12)))
    }
  })
})

test('note names use one letter each in seven-note scales', () => {
  expect(noteNames(G, 'major')).toEqual(['G', 'A', 'B', 'C', 'D', 'E', 'F♯'])
  expect(noteNames(F, 'major')).toEqual(['F', 'G', 'A', 'B♭', 'C', 'D', 'E'])
  expect(noteNames(F, 'blues')).toEqual(['F', 'A♭', 'B♭', 'C♭', 'C', 'E♭'])
  expect(noteNames(1, 'locrian')).toHaveLength(7)
})

test('names a spot as the scale spells it, and with sharps otherwise', () => {
  expect(noteName(1, 1, { root: F, scale: 'major' })).toBe('B♭')
  expect(noteName(1, 1, null)).toBe('A♯')
  expect(noteName(0, 2, { root: F, scale: 'major' })).toBe('F♯')
})
