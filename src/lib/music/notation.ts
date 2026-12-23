import { TICKS_PER_BAR, TICKS_PER_BEAT } from './exercises'

interface Timed {
  ticks: number
  rest?: boolean
}

/** How the rhythm of one note is drawn under the tab. */
export interface Mark {
  /** The beat it starts in, counted from the first. */
  beat: number
  endsBar: boolean
  /** As a part of the full length. */
  stem: 0 | 0.5 | 1
  dotted: boolean
  /** Lines at the bottom of the stem, one for 8ths and two for 16ths: how far each one reaches, in notes. */
  beams: number[]
  /** The middle of three notes in one beat. */
  triplet: boolean
}

const beamCount = ({ ticks, rest }: Timed) => (rest || ticks >= TICKS_PER_BEAT ? 0 : ticks < 4 ? 2 : 1)

export function notate(notes: Timed[]): Mark[] {
  let end = 0
  const placed = notes.map(note => {
    const beat = Math.floor(end / TICKS_PER_BEAT)
    end += note.ticks
    return { ...note, beat, end, count: beamCount(note) }
  })
  return placed.map(({ ticks, rest, beat, end, count }, i) => {
    const [before, after] = [placed[i - 1], placed[i + 1]].map(n => (n?.beat === beat ? n : undefined))
    const beams = Array.from({ length: count }, (_, level) => {
      if (after && after.count > level) return 1
      if (before && before.count > level) return 0
      return before?.count ? -0.35 : 0.35
    })
    return {
      beat,
      endsBar: end % TICKS_PER_BAR === 0,
      stem: rest || ticks >= 48 ? 0 : ticks >= 24 ? 0.5 : 1,
      dotted: !rest && [9, 18, 36].includes(ticks),
      beams,
      // The last note of a loop can be longer.
      triplet: before?.ticks === 4 && ticks === 4 && !!after,
    }
  })
}

/** The first note of every page. Pages turn on a beat and hold as many whole beats as fit, in powers of two. */
export function paginate(marks: Mark[], room: number): number[] {
  const pages = (beats: number) => marks.flatMap(({ beat }, i) => {
    const page = Math.floor(beat / beats)
    return i === 0 || page !== Math.floor(marks[i - 1].beat / beats) ? [i] : []
  })
  const fits = (firsts: number[]) => firsts.every((first, i) => (firsts[i + 1] ?? marks.length) - first <= room)
  return [32, 16, 8, 4, 2].map(pages).find(fits) ?? pages(1)
}
