import { CHROMATIC, pitchClass } from '../music/scales'

export type Mark = 'right' | 'wrong' | 'missed'

export interface QuizOptions { sharps: boolean }

/** With the open strings, every note comes once on each string. */
export const LAST_FRET = 11

export const placeKey = (string: number, fret: number): string => `${string}-${fret}`

export const noteLabel = (pc: number): string =>
  CHROMATIC[pc].length === 1 ? CHROMATIC[pc] : `${CHROMATIC[pc]} / ${CHROMATIC[pc + 1]}♭`

/** One note at a time, to be found everywhere on the neck. */
export class Quiz {
  note = $state(0)
  marks = $state<Record<string, Mark>>({})
  finished = $state(false)
  #options: QuizOptions
  #random: () => number

  constructor(options: QuizOptions, random: () => number = Math.random) {
    this.#options = options
    this.#random = random
    this.note = this.#pick()
  }

  get places(): { string: number; fret: number }[] {
    return [0, 1, 2, 3]
      .flatMap(string => Array.from({ length: LAST_FRET + 1 }, (_, fret) => ({ string, fret })))
      .filter(p => pitchClass(p.string, p.fret) === this.note)
  }

  get found(): number {
    return Object.values(this.marks).filter(mark => mark === 'right').length
  }

  /** The mark the tap made, or `null` when it changed nothing. */
  tap(string: number, fret: number): Mark | null {
    const key = placeKey(string, fret)
    if (this.finished || this.marks[key]) return null
    const mark = pitchClass(string, fret) === this.note ? 'right' : 'wrong'
    this.marks[key] = mark
    this.finished = this.found === this.places.length
    return mark
  }

  showRest() {
    for (const { string, fret } of this.places) this.marks[placeKey(string, fret)] ??= 'missed'
    this.finished = true
  }

  next() {
    this.note = this.#pick(this.note)
    this.marks = {}
    this.finished = false
  }

  #pick(previous?: number): number {
    const pool = CHROMATIC.map((_, pc) => pc)
      .filter(pc => pc !== previous && (this.#options.sharps || CHROMATIC[pc].length === 1))
    return pool[Math.floor(this.#random() * pool.length)]
  }
}
