import { isInScale, OPEN_STRINGS, pitchClass, type ScaleId } from './scales'

export type Range = 'oneOctave' | 'twoOctaves' | 'fullBox' | 'wholeNeck'

export interface FretNote {
  string: number
  fret: number
  /** 0 is an open string, 1 to 4 are index to little finger. */
  finger: number
  /** Counts the places the hand moves between on the whole neck, from the nut. */
  position?: number
}

/** A note placed relative to the root fret. */
interface RouteNote {
  string: number
  offset: number
  finger: number
}

export interface RouteChoice {
  root: number
  scale: ScaleId
  range: Range
}

export interface PlacedRoute {
  rootString: number
  rootFret: number
  notes: FretNote[]
}

// Each note is string:offset/finger, with the offset in frets from the root.
const ONE_OCTAVE: Record<ScaleId, string> = {
  major: '0:0/2 0:2/4 1:-1/1 1:0/2 1:2/4 2:-1/1 2:1/3 2:2/4',
  minor: '0:0/1 0:2/3 0:3/4 1:0/1 1:2/3 1:3/4 2:0/1 2:2/3',
  minorPentatonic: '0:0/1 0:3/4 1:0/1 1:2/3 2:0/1 2:2/3',
  majorPentatonic: '0:0/2 0:2/4 1:-1/1 1:2/4 2:-1/1 2:2/4',
  blues: '0:0/1 0:3/4 1:0/1 1:1/2 1:2/3 2:0/1 2:2/3',
  dorian: '0:0/1 0:2/3 0:3/4 1:0/1 1:2/3 2:-1/1 2:0/2 2:2/4',
  phrygian: '0:0/1 0:1/2 0:3/4 1:0/1 1:2/3 1:3/4 2:0/1 2:2/3',
  lydian: '0:0/2 0:2/4 1:-1/1 1:1/3 1:2/4 2:-1/1 2:1/3 2:2/4',
  mixolydian: '0:0/2 0:2/4 1:-1/1 1:0/2 1:2/4 2:-1/1 2:0/2 2:2/4',
  locrian: '0:0/1 0:1/2 0:3/4 1:0/1 1:1/2 1:3/4 2:0/1 2:2/3',
}

const TWO_OCTAVES: Record<ScaleId, string> = {
  major: '0:0/1 0:2/1 0:4/3 0:5/4 1:2/1 1:4/1 1:6/3 1:7/4 2:4/1 2:6/3 2:7/4 3:4/1 3:6/1 3:8/3 3:9/4',
  minor: '0:0/1 0:2/1 0:3/2 0:5/4 1:2/1 1:3/2 1:5/4 2:2/1 2:4/1 2:5/2 2:7/4 3:4/1 3:5/2 3:7/1 3:9/3',
  minorPentatonic: '0:0/1 0:3/1 0:5/1 0:7/3 1:5/1 1:7/1 1:10/4 2:7/1 2:9/3 3:7/1 3:9/3',
  majorPentatonic: '0:0/1 0:2/1 0:4/1 0:7/4 1:4/1 1:7/4 2:4/1 2:6/1 2:9/4 3:6/1 3:9/4',
  blues: '0:0/1 0:3/1 0:5/1 0:6/2 0:7/3 1:5/1 1:7/1 1:10/4 2:7/1 2:8/2 2:9/3 3:7/1 3:9/3',
  dorian: '0:0/1 0:2/1 0:3/2 0:5/4 1:2/1 1:4/1 1:5/2 1:7/4 2:4/1 2:5/2 2:7/4 3:4/1 3:6/1 3:7/2 3:9/4',
  phrygian: '0:0/1 0:1/2 0:3/4 1:0/1 1:2/1 1:3/2 1:5/4 2:2/1 2:3/1 2:5/2 2:7/4 3:4/1 3:5/2 3:7/1 3:9/3',
  lydian: '0:0/1 0:2/1 0:4/1 0:6/3 0:7/4 1:4/1 1:6/1 1:7/2 1:9/4 2:6/1 2:8/3 2:9/4 3:6/1 3:8/3 3:9/4',
  mixolydian: '0:0/1 0:2/1 0:4/3 0:5/4 1:2/1 1:4/1 1:5/2 1:7/4 2:4/1 2:6/1 2:7/2 2:9/4 3:6/1 3:7/2 3:9/4',
  locrian: '0:0/1 0:1/2 0:3/1 0:5/3 0:6/4 1:3/1 1:5/1 1:7/3 1:8/4 2:5/1 2:7/1 2:8/2 2:10/4 3:7/1 3:9/3',
}

const parse = (table: string): RouteNote[] =>
  table.split(' ').map(note => {
    const [string, offset, finger] = note.split(/[:/]/).map(Number)
    return { string, offset, finger }
  })

/** Every scale note in four frets, on all strings. */
function fullBox(choice: RouteChoice, low: number): FretNote[] {
  return OPEN_STRINGS.flatMap((_, string) => {
    const notes = [0, 1, 2, 3].map(i => ({ string, fret: low + i, finger: i + 1 }))
    // Four frets leave a one-note gap between strings, reached by stretching down on the next string.
    if (string > 0) notes.unshift({ string, fret: low - 1, finger: low === 1 ? 0 : 1 })
    return notes.filter(n => isInScale(choice.root, choice.scale, n.string, n.fret))
  })
}

/** Five notes that each start a position. Together the positions hold every note of the scale. */
const POSITION_STARTS: Record<ScaleId, number[]> = {
  major: [0, 2, 4, 7, 9],
  minor: [0, 3, 5, 7, 10],
  minorPentatonic: [0, 3, 5, 7, 10],
  majorPentatonic: [0, 2, 4, 7, 9],
  blues: [0, 3, 5, 7, 10],
  dorian: [0, 3, 5, 7, 10],
  phrygian: [0, 3, 5, 7, 10],
  lydian: [0, 2, 4, 7, 9],
  mixolydian: [0, 2, 4, 7, 9],
  locrian: [0, 3, 5, 6, 10],
}

/** Up one position and down the next, from the lowest one that needs no open strings. */
function wholeNeck(choice: RouteChoice): FretNote[] {
  const rootFinger = parse(ONE_OCTAVE[choice.scale])[0].finger
  return POSITION_STARTS[choice.scale]
    .map(start => choice.root + start - pitchClass(0, 0) + (start ? 0 : 1 - rootFinger))
    .map(fret => 2 + ((fret + 22) % 12))
    .sort((a, b) => a - b)
    .flatMap((low, position) => {
      const notes = fullBox(choice, low).map(n => ({ ...n, position }))
      return position % 2 ? notes.reverse() : notes
    })
}

function place(notes: RouteNote[], rootString: number, choice: RouteChoice, lowestRoot: number, maxFret: number) {
  let rootFret = (choice.root - pitchClass(rootString, 0) + 12) % 12
  if (rootFret < lowestRoot) rootFret += 12
  if (notes.some(n => rootFret + n.offset > maxFret)) return null
  return {
    rootString,
    rootFret,
    notes: notes.map(({ string, offset, finger }) => {
      const fret = rootFret + offset
      return { string, fret, finger: fret === 0 ? 0 : finger }
    }),
  }
}

/** Puts a route on the neck at its lowest position, or returns null when it doesn't fit. */
export function buildRoute(choice: RouteChoice, maxFret: number): PlacedRoute | null {
  if (choice.range === 'twoOctaves') return place(parse(TWO_OCTAVES[choice.scale]), 0, choice, 0, maxFret)

  // Some boxes reach one fret below the root. Leaving room for that in all of them keeps a key in one place for every scale.
  const box = parse(ONE_OCTAVE[choice.scale])
  const [onE, onA] = [0, 1].map(rootString =>
    place(box.map(n => ({ ...n, string: n.string + rootString })), rootString, choice, 2, maxFret),
  )
  const placed = onE && onA ? (onA.rootFret < onE.rootFret ? onA : onE) : (onE ?? onA)
  if (!placed || choice.range === 'oneOctave') return placed
  if (choice.range === 'wholeNeck') return { ...placed, notes: wholeNeck(choice) }
  return { ...placed, notes: fullBox(choice, placed.rootFret + 1 - box[0].finger) }
}
