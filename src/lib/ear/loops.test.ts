import { describe, expect, test } from 'vitest'
import { noteNames, scaleById } from '../music/scales'
import { ask, chordName, keyText, STYLES, typesFor, type Chord, type Style } from './loops'

const REAL = ['pop', 'rock', 'blues', 'metal'] as const
const ALL: Style[] = [...REAL, 'surprise']

/** `random` for one question: which loop (0 to 1), then the home note as a pitch class. */
const draw = (loop: number, root: number) => {
  const values = [loop, (root + 0.5) / 12]
  return () => values.shift()!
}
const every = (style: Style) =>
  [...new Map(Array.from({ length: 1000 }, (_, i) => ask(style, undefined, draw((i + 0.5) / 1000, 0))).map(q => [q.id, q])).values()]
const same = (a: Chord) => (b: Chord) => a.root === b.root && a.type === b.type
const names = (chords: Chord[], key: Parameters<typeof chordName>[1]) => chords.map(c => chordName(c, key)).join(' ')

test('labels, Mix first and Surprise me last', () => {
  expect(Object.values(STYLES)).toEqual(['Mix', 'Pop', 'Rock', 'Blues', 'Metal', 'Surprise me'])
})

test.each([...REAL.map(style => [style, 8] as const), ['surprise', 250] as const])('%s has %i loops', (style, count) => {
  expect(every(style)).toHaveLength(count)
})

test.each(ALL)('%s: chords and homes are choices, choices are steps of the scale and of the style', style => {
  for (const q of every(style)) {
    for (const chord of [...q.chords, ...q.homes]) expect(q.choices.some(same(chord)), q.id).toBe(true)
    expect(q.choices).toHaveLength(6)
    for (const choice of q.choices) {
      expect(scaleById(q.scale).intervals, q.id).toContain((choice.root - q.root + 12) % 12)
      expect(typesFor(style)).toContain(choice.type)
    }
  }
})

test.each([['pop', ['major', 'minor']], ['surprise', ['major', 'minor']], ['blues', ['major', 'minor', 'seventh']], ['rock', ['power']], ['metal', ['power']]] as const)(
  'types for %s', (style, types) => expect(typesFor(style)).toEqual(types),
)

describe('surprise', () => {
  test('four chords from home, no neighbours equal, the relative home exactly when it is in the loop', () => {
    for (const q of every('surprise')) {
      const [home, relative] = q.homes
      expect(q.chords).toHaveLength(4)
      expect(same(home)(q.chords[0]), q.id).toBe(true)
      q.chords.slice(1).forEach((c, i) => expect(same(c)(q.chords[i]), q.id).toBe(false))
      const other = q.choices.find(same(
        home.type === 'major' ? { root: (home.root + 9) % 12, type: 'minor' } : { root: (home.root + 3) % 12, type: 'major' },
      ))!
      expect(relative, q.id).toEqual(q.chords.some(same(other)) ? other : undefined)
    }
  })
})

test.each([[7, 'G D Em C', 'G'], [10, 'B♭ F Gm E♭', 'B♭']])('moves the loop to root %i', (root, chords, home) => {
  const q = ask('pop', undefined, draw(0, root))
  expect(q.root).toBe(root)
  expect(names(q.chords, q)).toBe(chords)
  expect(names(q.homes, q)).toBe(home)
  expect(q.id).toBe('pop:G D Em C')
})

test('mix draws only the four real styles', () => {
  const styles = Array.from({ length: 100 }, (_, i) => ask('mix', undefined, () => i / 100).style)
  expect(new Set(styles)).toEqual(new Set(REAL))
})

test('never repeats the previous loop', () => {
  for (const style of ALL) {
    for (const value of [0, 0.5, 0.999]) {
      const first = ask(style, undefined, () => value)
      expect(ask(style, first.id, () => value).id).not.toBe(first.id)
    }
  }
})

test('draws a style from Mix by default', () => {
  expect(REAL).toContain(ask('mix').style)
})

test.each([
  ['pop', 0, 7, 'Key: G major'],
  ['blues', 0.999, 9, 'Key: A minor'],
  ['blues', 0, 9, 'Key: A blues'],
  ['rock', 0, 9, 'Home note: A'],
  ['metal', 0, 9, 'Home note: A'],
] as const)('key text for %s', (style, loop, root, text) => {
  expect(keyText(ask(style, undefined, draw(loop, root)))).toBe(text)
})

test('names chords with sharps without a key', () => {
  expect(chordName({ root: 10, type: 'minor' })).toBe('A♯m')
  expect(chordName({ root: 9, type: 'seventh' })).toBe('A7')
  expect(chordName({ root: 6, type: 'power' })).toBe('F♯')
})

test('a chord outside the scale gets a sharp name', () => {
  expect(chordName({ root: 1, type: 'major' }, { root: 7, scale: 'major' })).toBe('C♯')
  expect(noteNames(7, 'major')).not.toContain('C♯')
})
