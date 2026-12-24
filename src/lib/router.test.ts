import { expect, test } from 'vitest'
import { BUILTINS } from './builtins'
import { href, parseHash, type Screen } from './router.svelte'

const find = (id: string) => BUILTINS.find(r => r.id === id)

test.each<Screen>([
  { name: 'home' },
  { name: 'settings' },
  { name: 'ear' },
  { name: 'metronome' },
  { name: 'find' },
  { name: 'practice' },
  { name: 'play', routineId: 'warm-up', item: 1 },
  { name: 'adjust', routineId: 'learn-a-scale', item: 0 },
  { name: 'routine', routineId: 'speed' },
  { name: 'edit', routineId: 'warm-up' },
  { name: 'choose', routineId: 'learn-a-scale' },
  { name: 'write', exerciseId: 'new', routineId: 'warm-up' },
  { name: 'write', exerciseId: 'c1', routineId: 'warm-up' },
])('links back to $name', screen => expect(parseHash(href(screen), find)).toEqual(screen))

test('escapes ids', () => {
  const screen: Screen = { name: 'edit', routineId: 'a/b c' }
  expect(parseHash(href(screen), id => ({ ...BUILTINS[0], id }))).toEqual(screen)
})

test.each([
  '', '#', '#/nonsense', '#/play', '#/play/gone/0', '#/play/warm-up', '#/play/warm-up/99', '#/play/warm-up/x',
  '#/play/warm-up/-1', '#/play/warm-up/1.5', '#/edit/gone', '#/routine', '#/routine/gone', '#/choose', '#/choose/gone', '#/edit/%E0%A4%A', '#/write/gone', '#/write/warm-up/%E0%A4%A', '#/write/warm-up',
])('%s goes home', hash => expect(parseHash(hash, find)).toEqual({ name: 'home' }))

test('only scales can be adjusted', () =>
  expect(parseHash('#/adjust/warm-up/0', find)).toEqual({ name: 'play', routineId: 'warm-up', item: 0 }))
