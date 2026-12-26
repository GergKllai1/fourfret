export type ScaleId =
  | 'major' | 'minor' | 'minorPentatonic' | 'majorPentatonic' | 'blues'
  | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'locrian'

export interface Scale {
  id: ScaleId
  label: string
  intervals: number[]
  sound: string
  use: string
}

export const SCALES: Scale[] = [
  {
    id: 'major', label: 'major', intervals: [0, 2, 4, 5, 7, 9, 11],
    sound: 'Bright and settled: the familiar do-re-mi. Most other scales are explained by comparing them to this one.',
    use: 'Basslines over major chords and songs in a major key.',
  },
  {
    id: 'minor', label: 'natural minor', intervals: [0, 2, 3, 5, 7, 8, 10],
    sound: 'Darker and more serious than major.',
    use: 'Rock, metal and pop in a minor key.',
  },
  {
    id: 'minorPentatonic', label: 'minor pentatonic', intervals: [0, 3, 5, 7, 10],
    sound: 'Five strong notes that are hard to get wrong.',
    use: 'Rock, blues and funk riffs and fills.',
  },
  {
    id: 'majorPentatonic', label: 'major pentatonic', intervals: [0, 2, 4, 7, 9],
    sound: 'Open and cheerful, like major without its two tensest notes.',
    use: 'Country, soul and pop lines over major chords.',
  },
  {
    id: 'blues', label: 'blues', intervals: [0, 3, 5, 6, 7, 10],
    sound: 'Minor pentatonic plus one gritty “blue” note.',
    use: 'Blues and rock. Pass through the blue note rather than resting on it.',
  },
  {
    id: 'dorian', label: 'Dorian', intervals: [0, 2, 3, 5, 7, 9, 10],
    sound: 'Minor, but a little brighter.',
    use: 'Funk, soul and jazz over minor chords.',
  },
  {
    id: 'phrygian', label: 'Phrygian', intervals: [0, 1, 3, 5, 7, 8, 10],
    sound: 'Dark and tense, with a Spanish flavour.',
    use: 'Metal and flamenco-style lines.',
  },
  {
    id: 'lydian', label: 'Lydian', intervals: [0, 2, 4, 6, 7, 9, 11],
    sound: 'Major with a dreamy, floating note.',
    use: 'Film-like and jazzy lines over major chords.',
  },
  {
    id: 'mixolydian', label: 'Mixolydian', intervals: [0, 2, 4, 5, 7, 9, 10],
    sound: 'Major with a bluesy edge.',
    use: 'Blues, funk and rock over dominant seventh chords.',
  },
  {
    id: 'locrian', label: 'Locrian', intervals: [0, 1, 3, 5, 6, 8, 10],
    sound: 'Unstable, it never quite settles.',
    use: 'Half-diminished chords in jazz, and heavy riffs.',
  },
]

export const scaleById = (id: ScaleId): Scale => SCALES.find(s => s.id === id)!

const STEP_NAMES = ['', 'half', 'whole', '1½']
/** The step after each note, up to the octave. */
export const stepNames = (id: ScaleId): string[] =>
  scaleById(id).intervals.map((from, i, all) => STEP_NAMES[(all[i + 1] ?? 12) - from])

export const OPEN_STRINGS = [28, 33, 38, 43]
export const STRING_NAMES = ['E', 'A', 'D', 'G']

export const pitchClass = (string: number, fret: number): number => (OPEN_STRINGS[string] + fret) % 12

export const isInScale = (root: number, scale: ScaleId, string: number, fret: number): boolean =>
  scaleById(scale).intervals.includes((pitchClass(string, fret) - root + 12) % 12)

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11]

function spell(letter: number, pc: number): { name: string; accidentals: number } {
  const diff = ((pc - LETTER_PITCH[letter] + 18) % 12) - 6
  return { name: LETTERS[letter] + (diff < 0 ? '♭' : '♯').repeat(Math.abs(diff)), accidentals: Math.abs(diff) }
}

const DEGREES: Partial<Record<ScaleId, { parent: ScaleId; letters: number[] }>> = {
  minorPentatonic: { parent: 'minor', letters: [0, 2, 3, 4, 6] },
  majorPentatonic: { parent: 'major', letters: [0, 1, 2, 4, 5] },
  blues: { parent: 'minor', letters: [0, 2, 3, 4, 4, 6] },
}

export const CHROMATIC = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

/** Name of the note at a spot, spelled as in the scale when there is one, otherwise with sharps. */
export function noteName(string: number, fret: number, key: { root: number; scale: ScaleId } | null): string {
  const pc = pitchClass(string, fret)
  const degree = key ? scaleById(key.scale).intervals.indexOf((pc - key.root + 12) % 12) : -1
  return key && degree >= 0 ? noteNames(key.root, key.scale)[degree] : CHROMATIC[pc]
}

/** Names of the scale's notes, using the enharmonic root with the fewest sharps and flats. */
export function noteNames(root: number, scale: ScaleId): string[] {
  const letters = DEGREES[scale]?.letters ?? [0, 1, 2, 3, 4, 5, 6]
  const parent = scaleById(DEGREES[scale]?.parent ?? scale).intervals
  const spellings = LETTERS.map((_, first) => first)
    .filter(first => spell(first, root).accidentals <= 1)
    .map(first => ({
      first,
      cost: parent.reduce((sum, step, i) => sum + spell((first + i) % 7, (root + step) % 12).accidentals, 0),
    }))
  const { first } = spellings.reduce((best, s) => (s.cost < best.cost ? s : best))
  return scaleById(scale).intervals.map((step, i) => spell((first + letters[i]) % 7, (root + step) % 12).name)
}
