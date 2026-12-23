import { expect, test } from 'vitest'
import { WARM_UPS } from './builtins'
import { buildLoop, TICKS_PER_BAR } from './music/exercises'

const notes = (id: string) => {
  const loop = buildLoop(WARM_UPS.find(w => w.id === id)!.exercise, 20, [])
  return loop.notes.map(n => `${'EADG'[n.string]}${n.fret}`)
}

test('finger pairs go up and back with each pair', () => {
  const pairs = notes('finger-pairs')
  expect(pairs.slice(0, 8)).toEqual(['E5', 'E6', 'A5', 'A6', 'D5', 'D6', 'G5', 'G6'])
  expect(pairs.slice(8, 16)).toEqual(['G5', 'G6', 'D5', 'D6', 'A5', 'A6', 'E5', 'E6'])
  expect(pairs).toHaveLength(6 * 16)
  expect(pairs.slice(-2)).toEqual(['E7', 'E8'])
})

test('the zigzag fills a bar on every string, up and back', () => {
  const bar = (string: string) => [0, 2, 1, 3, 2, 4, 3, 2].map(fret => `${string}${fret}`)
  expect(notes('zigzag')).toEqual([...'EADGGDAE'].flatMap(bar))
})

test('the spider uses each finger on its own string', () => {
  expect(notes('spider')).toEqual(['E5', 'A6', 'D7', 'G8', 'G5', 'D6', 'A7', 'E8'])
})

test('every suggestion fills whole bars, has its own id and only the zigzag uses the wide low frets', () => {
  expect(new Set(WARM_UPS.map(w => w.id)).size).toBe(WARM_UPS.length)
  for (const { exercise, id } of WARM_UPS) {
    const loop = buildLoop(exercise, 20, [])
    expect(loop.notes.reduce((sum, n) => sum + n.ticks, 0) % TICKS_PER_BAR, id).toBe(0)
    if (exercise.kind !== 'scale' && id !== 'zigzag') expect(loop.notes.every(n => n.fret === 0 || n.fret >= 5), id).toBe(true)
  }
})
