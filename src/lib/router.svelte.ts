import type { Routine } from './data'
import { player } from './player/player.svelte'
import { store } from './store.svelte'

export type Screen =
  | { name: 'home' }
  | { name: 'settings' }
  | { name: 'ear' }
  | { name: 'metronome' }
  | { name: 'practice' }
  | { name: 'find' }
  | { name: 'play'; routineId: string; item: number }
  | { name: 'routine' | 'choose'; routineId: string }

const HOME: Screen = { name: 'home' }

export function href(screen: Screen): string {
  if (screen.name === 'home') return '#/'
  if (screen.name === 'settings' || screen.name === 'ear' || screen.name === 'metronome' || screen.name === 'find' || screen.name === 'practice') {
    return `#/${screen.name}`
  }
  const base = `#/${screen.name}/${encodeURIComponent(screen.routineId)}`
  return 'item' in screen ? `${base}/${screen.item}` : base
}

/** Reads a link, falling back to home when it points at something that doesn't exist. */
export function parseHash(hash: string, findRoutine: (id: string) => Routine | undefined): Screen {
  const [, name, encodedId, item] = hash.split('/')
  if (name === 'settings' || name === 'ear' || name === 'metronome' || name === 'find' || name === 'practice') return { name }
  if (!encodedId) return HOME
  let routineId: string
  try {
    routineId = decodeURIComponent(encodedId)
  } catch {
    return HOME
  }
  const routine = findRoutine(routineId)
  if (!routine) return HOME
  if (name === 'routine' || name === 'choose') return { name, routineId }
  if (name !== 'play' || !/^\d+$/.test(item ?? '') || !routine.items[Number(item)]) return HOME
  return { name, routineId, item: Number(item) }
}

let hash = $state(typeof location === 'undefined' ? '' : location.hash)
globalThis.addEventListener?.('hashchange', () => (hash = location.hash))

export const router = {
  get screen(): Screen {
    return parseHash(hash, store.routine)
  },
}

export function go(screen: Screen, { replace = false } = {}) {
  if (replace) {
    history.replaceState(null, '', href(screen))
    hash = location.hash
  } else {
    location.hash = href(screen)
  }
}

let startOnOpen = false

/** Opens an exercise and starts it. Call this straight from a tap. */
export function open(routineId: string, item: number) {
  player.prepare()
  startOnOpen = true
  go({ name: 'play', routineId, item })
}
export function takeStart() {
  const start = startOnOpen
  startOnOpen = false
  return start
}
