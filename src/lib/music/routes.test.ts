import { describe, expect, test } from 'vitest'
import { buildRoute, type FretNote, type Range } from './routes'
import { noteName, noteNames, OPEN_STRINGS, SCALES, type ScaleId } from './scales'

const at = (notes: FretNote[]) => notes.map(n => `${n.string}:${n.fret}/${n.finger}`).join(' ')
const pitch = (n: FretNote) => OPEN_STRINGS[n.string] + n.fret
const build = (root: number, scale: ScaleId, range: Range, maxFret = 20) =>
  buildRoute({ root, scale, range }, maxFret)
const rootsThatFit = (scale: ScaleId, range: Range, maxFret = 20) =>
  Array.from({ length: 12 }, (_, root) => root).filter(root => build(root, scale, range, maxFret))
const [C, E, F, G, A] = [0, 4, 5, 7, 9]

test('G major, one octave is the box', () =>
  expect(at(build(G, 'major', 'oneOctave')!.notes)).toBe('0:3/2 0:5/4 1:2/1 1:3/2 1:5/4 2:2/1 2:4/3 2:5/4'))

test('G major, two octaves', () =>
  expect(at(build(G, 'major', 'twoOctaves')!.notes)).toBe(
    '0:3/1 0:5/1 0:7/3 0:8/4 1:5/1 1:7/1 1:9/3 1:10/4 2:7/1 2:9/3 2:10/4 3:7/1 3:9/1 3:11/3 3:12/4',
  ))

test('G dorian moves the hand back one fret', () =>
  expect(at(build(G, 'dorian', 'oneOctave')!.notes)).toBe('0:3/1 0:5/3 0:6/4 1:3/1 1:5/3 2:2/1 2:3/2 2:5/4'))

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

test('G major pentatonic on the whole neck, up one position and down the next', () => {
  const { notes } = build(G, 'majorPentatonic', 'wholeNeck')!
  const frets = [0, 1, 2, 3, 4].map(p => notes.filter(n => n.position === p).map(n => `${n.string}:${n.fret}`).join(' '))
  expect(frets).toEqual([
    '0:3 0:5 1:2 1:5 2:2 2:5 3:2 3:4',
    '3:7 3:4 2:7 2:5 1:7 1:5 0:7 0:5',
    '0:7 0:10 1:7 1:10 2:7 2:9 3:7 3:9',
    '3:12 3:9 2:12 2:9 1:12 1:10 0:12 0:10',
    '0:12 0:15 1:12 1:14 2:12 2:14 3:12 3:14',
  ])
})

test('a route that does not fit the neck is null', () => {
  expect(build(3, 'major', 'twoOctaves', 19)).toBeNull()
  expect(rootsThatFit('major', 'twoOctaves')).toHaveLength(12)
})

describe.each(SCALES.map(s => s.id))('%s', scale => {
  const intervals = SCALES.find(s => s.id === scale)!.intervals

  test.each([['oneOctave', 1], ['twoOctaves', 2]] as const)('%s plays the scale root to root on the neck', (range, octaves) => {
    const steps = Array.from({ length: octaves }, (_, o) => intervals.map(i => i + 12 * o)).flat().concat(12 * octaves)
    const roots = rootsThatFit(scale, range)
    expect(roots.length).toBeGreaterThan(9)
    for (const root of roots) {
      const { notes } = build(root, scale, range)!
      expect(pitch(notes[0]) % 12).toBe(root)
      expect(notes.map(n => pitch(n) - pitch(notes[0]))).toEqual(steps)
      expect(notes.every(n => n.fret >= 0 && n.fret <= 20 && (n.fret === 0) === (n.finger === 0))).toBe(true)
    }
  })

  test.each(['oneOctave', 'twoOctaves'] as const)('%s never shifts more than three frets', range => {
    const hand = build(G, scale, range)!.notes.map(n => n.fret - n.finger + 1)
    expect(Math.max(...hand.slice(1).map((p, i) => Math.abs(p - hand[i])))).toBeLessThanOrEqual(3)
  })

  test('the whole neck has every note of the scale, in five places that only go up', () => {
    for (let root = 0; root < 12; root++) {
      const { notes } = build(root, scale, 'wholeNeck')!
      const places = [0, 1, 2, 3, 4].map(p => notes.filter(n => n.position === p))
      const lowest = places.map(p => Math.min(...p.filter(n => n.string === 0).map(n => n.fret)))
      expect(lowest).toEqual([...new Set(lowest)].sort((a, b) => a - b))
      expect(notes.every(n => n.fret > 0 && n.fret <= 17)).toBe(true)
      for (const string of [0, 1, 2, 3]) {
        const got = [...new Set(notes.filter(n => n.string === string).map(n => n.fret))].sort((a, b) => a - b)
        const all = Array.from({ length: got.at(-1)! - got[0] + 1 }, (_, i) => got[0] + i)
        expect(got).toEqual(all.filter(fret => intervals.includes((OPEN_STRINGS[string] + fret - root + 120) % 12)))
        expect(new Set(got.map(fret => fret % 12)).size).toBe(intervals.length)
      }
      for (const place of places) {
        const pitches = place.map(pitch).sort((a, b) => a - b)
        const span = Array.from({ length: pitches.at(-1)! - pitches[0] + 1 }, (_, i) => pitches[0] + i)
        expect(pitches).toEqual(span.filter(p => intervals.includes((p - root + 120) % 12)))
      }
    }
  })

  test('full box has every scale note in its span, once', () => {
    for (const root of rootsThatFit(scale, 'fullBox')) {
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
