import { expect, test } from 'vitest'
import { BUILTINS } from './builtins'
import { BASE, href, parse, routineScreen, type Screen } from './router.svelte'
import { store } from './store.svelte'

const find = (id: string) => BUILTINS.find(r => r.id === id)
const read = (address: string) => parse(new URL(address, 'https://example.com'), find)

test.each<[Screen, string]>([
  [{ name: 'home' }, ''],
  [{ name: 'metronome' }, 'metronome/'],
  [{ name: 'find' }, 'find-the-note/'],
  [{ name: 'ear' }, 'guess-the-chords/'],
  [{ name: 'routine', routineId: 'warm-up' }, 'warm-up/'],
  [{ name: 'routine', routineId: 'learn-a-scale' }, 'scales/'],
  [{ name: 'routine', routineId: 'speed' }, 'speed/'],
  [{ name: 'scale', scale: 'major' }, 'scales/major/'],
  [{ name: 'scale', scale: 'minor' }, 'scales/natural-minor/'],
  [{ name: 'scale', scale: 'mixolydian' }, 'scales/mixolydian/'],
  [{ name: 'settings' }, '#/settings'],
  [{ name: 'play', routineId: 'warm-up', item: 1 }, '#/play/warm-up/1'],
  [{ name: 'choose', routineId: 'learn-a-scale' }, '#/choose/learn-a-scale'],
])('%o is at %s', (screen, address) => {
  expect(href(screen)).toBe(BASE + address)
  expect(read(BASE + address)).toEqual(screen)
})

test.each<[string, Screen]>([
  ['#/ear', { name: 'ear' }],
  ['#/metronome', { name: 'metronome' }],
  ['#/find', { name: 'find' }],
  ['#/routine/speed', { name: 'routine', routineId: 'speed' }],
  ['metronome', { name: 'metronome' }],
  ['metronome/index.html', { name: 'metronome' }],
])('also reads %s', (address, screen) => expect(read(BASE + address)).toEqual(screen))

test.each([
  '#', '#/nonsense', '#/play', '#/play/gone/0', '#/play/warm-up', '#/play/warm-up/99', '#/play/warm-up/x',
  '#/play/warm-up/-1', '#/play/warm-up/1.5', '#/play/%E0%A4%A/0', '#/routine', '#/routine/gone', '#/choose', '#/choose/gone',
  '#/edit/warm-up', '#/practice', 'practice/', 'index.html', 'nonsense/', 'learn-a-scale/', 'metronome/more/', 'scales/nonsense/',
])('%s goes home', address => expect(read(BASE + address)).toEqual({ name: 'home' }))

test('Scales opens at the scale it is in', () => {
  expect(href(routineScreen('learn-a-scale'))).toBe(`${BASE}scales/major/`)
  store.setKey('learn-a-scale', { scale: 'dorian' })
  expect(href(routineScreen('learn-a-scale'))).toBe(`${BASE}scales/dorian/`)
  store.updateItem('learn-a-scale', { ...store.routine('learn-a-scale')!.items[0], exercise: { ...store.routine('learn-a-scale')!.items[0].exercise, scale: 'major' } as never })
  expect(href(routineScreen('learn-a-scale'))).toBe(`${BASE}scales/`)
  expect(href(routineScreen('speed'))).toBe(`${BASE}speed/`)
})
