import type { FretNote } from './routes'

export interface TabNote {
  string: number
  fret: number
  ticks: number
  /** Left out when it should be suggested. */
  finger?: number
  /** Silence. String and fret mean nothing then. */
  rest?: true
}

export const MAX_NOTES = 256
export const LENGTHS: { ticks: number; label: string; short: string }[] = [
  { ticks: 48, label: 'Whole', short: '1' },
  { ticks: 24, label: 'Half', short: '1/2' },
  { ticks: 18, label: 'Dotted quarter', short: '1/4.' },
  { ticks: 12, label: 'Quarter', short: '1/4' },
  { ticks: 6, label: '8th', short: '1/8' },
  { ticks: 4, label: 'Triplet', short: '1/8T' },
  { ticks: 3, label: '16th', short: '1/16' },
]

/**
 * Reads a text tab for 4 strings in standard tuning. Text tabs hold no rhythm, so every note becomes an 8th.
 * `dropped` counts notes left out because another one sounds at the same time. Null when it isn't such a tab.
 */
export function parseTab(text: string): { notes: TabNote[]; dropped: number } | null {
  const rows: string[][] = [[]]
  for (const line of text.replace(/[–—]/g, '-').split(/\r?\n/)) {
    if (/-{2}|-\d+-|\|-/.test(line)) rows.at(-1)!.push(line)
    else rows.push([])
  }
  const notes: TabNote[] = []
  let dropped = 0
  for (const row of rows.filter(r => r.length)) {
    const names = row.map(line => line.match(/^\s*([a-g][#b]?)/i)?.[1] ?? '').join('').toUpperCase()
    if (row.length !== 4 || (names && names !== 'GDAE')) return null
    const found = row.flatMap((line, i) =>
      [...line.matchAll(/(?<![x×\d]\s*)\d+/gi)].flatMap(({ 0: digits, index }) => {
        const frets = Number(digits) <= 24 ? [digits] : [...digits]
        return frets.map((fret, j) => ({ column: index + j, string: 3 - i, fret: Number(fret) }))
      }),
    )
    found.sort((a, b) => a.column - b.column || a.string - b.string)
    const single = found.filter((n, i) => n.column !== found[i - 1]?.column)
    dropped += found.length - single.length
    notes.push(...single.map(({ string, fret }) => ({ string, fret, ticks: 6 })))
  }
  return notes.length ? { notes: notes.slice(0, MAX_NOTES), dropped } : null
}

/** One finger per fret, moving the hand only when the next note is out of reach. */
export function suggestFingers<T extends Omit<FretNote, 'finger'> & { finger?: number }>(notes: T[]): (T & FretNote)[] {
  const result: (T & FretNote)[] = []
  let position: T[] = []
  const place = () => {
    const lowest = Math.min(...position.map(n => n.fret).filter(Boolean))
    result.push(...position.map(n => ({ ...n, finger: n.finger ?? (n.fret && n.fret - lowest + 1) })))
    position = []
  }
  for (const note of notes) {
    const frets = [...position, note].map(n => n.fret).filter(Boolean)
    if (Math.max(...frets) - Math.min(...frets) > 3) place()
    position.push(note)
  }
  place()
  return result
}
