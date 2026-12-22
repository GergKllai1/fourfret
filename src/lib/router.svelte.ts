import type { Routine } from './data'
import { store } from './store.svelte'

export type Screen =
  | { name: 'home' }
  | { name: 'play' | 'adjust'; routineId: string; item: number }
  | { name: 'edit'; routineId: string }

const HOME: Screen = { name: 'home' }

export function href(screen: Screen): string {
  if (screen.name === 'home') return '#/'
  const base = `#/${screen.name}/${encodeURIComponent(screen.routineId)}`
  return screen.name === 'edit' ? base : `${base}/${screen.item}`
}

/** Reads a link, falling back to home when it points at something that doesn't exist. */
export function parseHash(hash: string, findRoutine: (id: string) => Routine | undefined): Screen {
  const [, name, encodedId, item] = hash.split('/')
  if (!encodedId) return HOME
  let routineId: string
  try {
    routineId = decodeURIComponent(encodedId)
  } catch {
    return HOME
  }
  const routine = findRoutine(routineId)
  if (!routine) return HOME
  if (name === 'edit') return { name, routineId }
  if (name !== 'play' && name !== 'adjust') return HOME
  const exercise = /^\d+$/.test(item ?? '') ? routine.items[Number(item)]?.exercise : undefined
  if (!exercise) return HOME
  const adjustable = exercise.kind === 'scale' && exercise.range !== 'fullBox'
  return { name: adjustable ? name : 'play', routineId, item: Number(item) }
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
