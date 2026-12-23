import { CHROMATIC, noteNames, scaleById, type ScaleId } from '../music/scales'

export type ChordType = 'major' | 'minor' | 'seventh' | 'power'

/** `root` is a pitch class, 0 for C. */
export interface Chord { root: number; type: ChordType }

export type Style = 'pop' | 'rock' | 'blues' | 'metal' | 'surprise'

export const STYLES: Record<Style | 'mix', string> = {
  mix: 'Mix', pop: 'Pop', rock: 'Rock', blues: 'Blues', metal: 'Metal', surprise: 'Surprise me',
}

export interface Question {
  /** Style and loop as written, the same in every key. */
  id: string
  style: Style
  /** Pitch class of the home note. */
  root: number
  scale: ScaleId
  chords: Chord[]
  /** Accepted home chords, the main one first. */
  homes: Chord[]
  /** The six for Easy. */
  choices: Chord[]
}

const SUFFIX: Record<ChordType, string> = { major: '', minor: 'm', seventh: '7', power: '' }

export const typesFor = (style: Style): ChordType[] =>
  style === 'rock' || style === 'metal' ? ['power'] : style === 'blues' ? ['major', 'minor', 'seventh'] : ['major', 'minor']

function parse(style: Style, name: string): Chord {
  const root = CHROMATIC.indexOf(name[0])
  if (style === 'rock' || style === 'metal') return { root, type: 'power' }
  return { root, type: name.endsWith('7') ? 'seventh' : name.endsWith('m') ? 'minor' : 'major' }
}

/** A loop may end in a second accepted home, as in "Em C G D (Em)". */
function group(style: Style, home: string, scale: ScaleId, choices: string, loops: string[]): Question[] {
  const chords = (text: string) => text.split(' ').map(name => parse(style, name))
  return loops.map(loop => {
    const [text, second] = loop.replace(')', '').split(' (')
    const homes = chords(second ? `${home} ${second}` : home)
    return { id: `${style}:${loop}`, style, root: homes[0].root, scale, chords: chords(text), homes, choices: chords(choices) }
  })
}

const POP_CHOICES = 'G Am Bm C D Em'

/** Every four-chord loop from `home` with no chord twice in a row. */
function surprise(home: string, scale: ScaleId, relative: string): Question[] {
  let loops = [[home]]
  for (let i = 1; i < 4; i++) {
    loops = loops.flatMap(loop => POP_CHOICES.split(' ').filter(c => c !== loop.at(-1)).map(c => [...loop, c]))
  }
  const written = loops.map(loop => loop.join(' ') + (loop.includes(relative) ? ` (${relative})` : ''))
  return group('surprise', home, scale, POP_CHOICES, written)
}

const LOOPS: Record<Style, Question[]> = {
  pop: group('pop', 'G', 'major', POP_CHOICES, [
    'G D Em C', 'G Em C D', 'G C G D', 'G C Em D', 'G Em D C', 'Em C G D (Em)', 'Am D G C', 'C D Bm Em (Em)',
  ]),
  rock: group('rock', 'A', 'minor', 'A C D E F G', [
    'A G D A (D)', 'A D E D', 'A E D A', 'A D A E', 'A C D A', 'A G D E', 'A G F G', 'A F G A',
  ]),
  blues: [
    ...group('blues', 'A7', 'minor', 'A7 B7 C7 D7 E7 G7', [
      'A7 D7 A7 E7', 'A7 D7 E7 D7', 'A7 A7 D7 E7', 'A7 E7 D7 A7', 'A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7',
    ]),
    ...group('blues', 'Am', 'minor', 'Am C Dm E7 F G', ['Am Dm Am E7', 'Am G F E7', 'Am F E7 Am']),
  ],
  metal: group('metal', 'E', 'phrygian', 'E F G B C D', [
    'E C D E', 'E D C D', 'E F E D', 'E G D C (G)', 'E D C B', 'E G F E', 'E F G F', 'E C G D (G)',
  ]),
  surprise: [...surprise('G', 'major', 'Em'), ...surprise('Em', 'minor', 'G')],
}

const MIXED: Style[] = ['pop', 'rock', 'blues', 'metal']

/** A loop of the style in a random key, other than `previous`. */
export function ask(style: Style | 'mix', previous?: string, random: () => number = Math.random): Question {
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]
  const loop = pick(LOOPS[style === 'mix' ? pick(MIXED) : style].filter(q => q.id !== previous))
  const root = Math.floor(random() * 12)
  const move = (chords: Chord[]) => chords.map(c => ({ ...c, root: (c.root - loop.root + root + 12) % 12 }))
  return { ...loop, root, chords: move(loop.chords), homes: move(loop.homes), choices: move(loop.choices) }
}

/** "Em", "A7", "F♯": spelled as in the key when there is one, otherwise with sharps. */
export function chordName(chord: Chord, key?: Pick<Question, 'root' | 'scale'>): string {
  const degree = key ? scaleById(key.scale).intervals.indexOf((chord.root - key.root + 12) % 12) : -1
  const note = key && degree >= 0 ? noteNames(key.root, key.scale)[degree] : CHROMATIC[chord.root]
  return note + SUFFIX[chord.type]
}

export function keyText({ root, scale, homes }: Question): string {
  const [note] = noteNames(root, scale)
  const { type } = homes[0]
  if (type === 'power') return `Home note: ${note}`
  return `Key: ${note} ${type === 'seventh' ? 'blues' : type}`
}
