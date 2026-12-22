import type { Fingering, FretNote, PlacedRoute, RouteChoice } from './routes'
import { isInScale } from './scales'

const BIG_SHIFT = 4

function fingerFor(fret: number, neighbour: FretNote | undefined): number {
  if (fret === 0) return 0
  if (!neighbour || neighbour.finger === 0) return 1
  const finger = fret - (neighbour.fret - neighbour.finger + 1) + 1
  return finger >= 1 && finger <= 4 ? finger : 1
}

/** Moves one note, or returns null when the new spot is outside the scale. */
export function moveNote(
  notes: FretNote[],
  index: number,
  to: { string: number; fret: number },
  { root, scale }: RouteChoice,
): FretNote[] | null {
  if (!isInScale(root, scale, to.string, to.fret)) return null
  const finger = fingerFor(to.fret, notes[index === 0 ? 1 : index - 1])
  return notes.with(index, { string: to.string, fret: to.fret, finger })
}

/** Frets the hand has to jump from the previous note, or null when it is an easy reach. */
export function shiftBefore(notes: FretNote[], index: number): number | null {
  const [from, to] = [notes[index - 1], notes[index]]
  if (!from || from.fret === 0 || to.fret === 0) return null
  const distance = Math.abs(to.fret - from.fret)
  return distance > BIG_SHIFT ? distance : null
}

export const toFingering = (
  notes: FretNote[],
  { rootString, rootFret }: Pick<PlacedRoute, 'rootString' | 'rootFret'>,
  { scale, range, route }: RouteChoice,
  name: string,
  id: string = crypto.randomUUID(),
): Fingering => ({
  id,
  name,
  updatedAt: new Date().toISOString(),
  scale,
  range,
  route,
  rootString,
  notes: notes.map(({ string, fret, finger }) => ({ string, offset: fret - rootFret, finger })),
})
