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
  { name: 'routine', routineId: 'speed' },
  { name: 'choose', routineId: 'learn-a-scale' },
])('links back to $name', screen => expect(parseHash(href(screen), find)).toEqual(screen))

test('escapes ids', () => {
  const screen: Screen = { name: 'routine', routineId: 'a/b c' }
  expect(parseHash(href(screen), id => ({ ...BUILTINS[0], id }))).toEqual(screen)
})

test.each([
  '', '#', '#/nonsense', '#/play', '#/play/gone/0', '#/play/warm-up', '#/play/warm-up/99', '#/play/warm-up/x',
  '#/play/warm-up/-1', '#/play/warm-up/1.5', '#/play/%E0%A4%A/0', '#/routine', '#/routine/gone', '#/choose', '#/choose/gone', 
  '#/edit/warm-up', '#/write/warm-up/new', '#/adjust/learn-a-scale/0',
])('%s goes home', hash => expect(parseHash(hash, find)).toEqual({ name: 'home' }))
