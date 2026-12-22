import { expect, test } from 'vitest'
import { parseTab, suggestFingers } from './tab'

const played = (text: string) => parseTab(text)?.notes.map(n => `${'EADG'[n.string]}${n.fret}`).join(' ')

test('reads a tab from left to right', () => {
  const result = parseTab(`
    G|-----------5-7-|
    D|-------5-7-----|
    A|---5-7---------|
    E|-5-------------|`)
  expect(result!.notes).toHaveLength(7)
  expect(result!.notes[0]).toEqual({ string: 0, fret: 5, ticks: 6 })
  expect(result!.dropped).toBe(0)
  expect(played(`G|-----------5-7-|\nD|-------5-7-----|\nA|---5-7---------|\nE|-5-------------|`)).toBe('E5 A5 A7 D5 D7 G5 G7')
})

test.each([
  ['no names', '------\n------\n-0-2--\n3-----', 'E3 A0 A2'],
  ['frets above nine', 'G|-12-----|\nD|----10--|\nA|--------|\nE|-------9|', 'G12 D10 E9'],
  ['several rows with text between', 'Verse\nG|---|\nD|---|\nA|-2-|\nE|---|\n\nChorus x2\nG|---|\nD|---|\nA|---|\nE|-3-|', 'A2 E3'],
  ['slides, hammer-ons and repeats', 'G|--------|\nD|-5h7----|\nA|-----7/9|\nE|--------| x4', 'D5 D7 A7 A9'],
  ['long dashes and Windows lines', 'G|–––––|\r\nD|–––––|\r\nA|–––––|\r\nE|–1–2–|', 'E1 E2'],
  ['close digits that are no fret', 'G|-----|\nD|-----|\nA|-57--|\nE|-----|', 'A5 A7'],
  ['small letters', 'g|----|\nd|----|\na|----|\ne|-1--|', 'E1'],
])('reads %s', (_, text, notes) => expect(played(text)).toBe(notes))

test('keeps the lowest of notes played together', () => {
  expect(played('G|-7-|\nD|-7-|\nA|-5-|\nE|---|')).toBe('A5')
  expect(parseTab('G|-7-|\nD|-7-|\nA|-5-|\nE|---|')!.dropped).toBe(2)
})

test.each([
  '',
  'hello',
  'G|---|\nD|---|\nA|---|\nE|---|',
  'e|-1-|\nB|---|\nG|---|\nD|---|\nA|---|\nE|---|',
  'G|---|\nD|---|\nA|---|\nD|-0-|',
])('rejects %j', text => expect(parseTab(text)).toBeNull())

const fingers = (...frets: number[]) => suggestFingers(frets.map(fret => ({ string: 0, fret, ticks: 6 }))).map(n => n.finger)

test('suggests one finger per fret, and shifts when the hand has to move', () => {
  expect(fingers(5, 6, 7, 8)).toEqual([1, 2, 3, 4])
  expect(fingers(3, 5, 2)).toEqual([2, 4, 1])
  expect(fingers(0, 3, 0, 5)).toEqual([0, 1, 0, 3])
  expect(fingers(1, 4, 7, 9)).toEqual([1, 4, 1, 3])
})

test('keeps fingers chosen by hand', () => {
  const notes = [{ string: 0, fret: 5, ticks: 6, finger: 2 }, { string: 0, fret: 7, ticks: 6 }]
  expect(suggestFingers(notes).map(n => n.finger)).toEqual([2, 3])
})
