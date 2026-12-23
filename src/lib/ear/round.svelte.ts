import { ask, type Chord, type Question, type Style } from './loops'

export const LOOPS_PER_ROUND = 5

export type Level = 'easy' | 'hard'

export interface Slot { answer: Chord | null; state: 'open' | 'right' | 'wrong' | 'shown' }

const same = (a: Chord, b: Chord) => a.root === b.root && a.type === b.type

/** Five loops to guess. On Hard the first slot is the home chord. */
export class Round {
  readonly level: Level
  question = $state() as Question
  slots = $state<Slot[]>([])
  selected = $state(0)
  number = $state(1)
  firstTry = $state(0)
  finished = $state(false)
  #style: Style | 'mix'
  #random: () => number
  #checked = false

  constructor(style: Style | 'mix', level: Level, random: () => number = Math.random) {
    this.level = level
    this.#style = style
    this.#random = random
    this.#ask()
  }

  get full(): boolean {
    return this.slots.every(s => s.answer)
  }

  get solved(): boolean {
    return this.slots.every(s => s.state === 'right' || s.state === 'shown')
  }

  select(slot: number) {
    this.selected = slot
  }

  pick(chord: Chord) {
    const slot = this.slots[this.selected]
    if (slot.state === 'right' || slot.state === 'shown') return
    slot.answer = chord
    slot.state = 'open'
    const count = this.slots.length
    const next = this.slots
      .map((_, i) => (this.selected + i + 1) % count)
      .find(i => !this.slots[i].answer || this.slots[i].state === 'wrong')
    this.selected = next ?? this.selected
  }

  check() {
    if (!this.full) return
    this.slots.forEach((slot, i) => {
      if (slot.state === 'open') slot.state = this.#accepted(i).some(c => same(c, slot.answer!)) ? 'right' : 'wrong'
    })
    const wrong = this.slots.findIndex(s => s.state === 'wrong')
    if (wrong >= 0) this.selected = wrong
    if (!this.#checked && this.slots.every(s => s.state === 'right')) this.firstTry++
    this.#checked = true
  }

  showAnswer() {
    this.slots.forEach((slot, i) => {
      if (slot.state === 'right') return
      slot.answer = this.#accepted(i)[0]
      slot.state = 'shown'
    })
  }

  next() {
    if (this.number === LOOPS_PER_ROUND) {
      this.finished = true
      return
    }
    this.number++
    this.#ask(this.question.id)
  }

  restart() {
    this.number = 1
    this.firstTry = 0
    this.finished = false
    this.#ask(this.question.id)
  }

  #accepted(slot: number): Chord[] {
    const { chords, homes } = this.question
    if (this.level === 'easy') return [chords[slot]]
    return slot === 0 ? homes : [chords[slot - 1]]
  }

  #ask(previous?: string) {
    this.question = ask(this.#style, previous, this.#random)
    const count = this.question.chords.length + (this.level === 'hard' ? 1 : 0)
    this.slots = Array.from({ length: count }, (): Slot => ({ answer: null, state: 'open' }))
    this.selected = 0
    this.#checked = false
  }
}
