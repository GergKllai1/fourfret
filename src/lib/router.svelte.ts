import { tick } from 'svelte'
import type { Routine } from './data'
import { SCALES, type ScaleId } from './music/scales'
import { player } from './player/player.svelte'
import { commonKey } from './routines'
import { store } from './store.svelte'

export type Screen =
  | { name: 'home' }
  | { name: 'settings' }
  | { name: 'ear' }
  | { name: 'metronome' }
  | { name: 'find' }
  | { name: 'play'; routineId: string; item: number }
  | { name: 'routine' | 'choose'; routineId: string }
  | { name: 'scale'; scale: ScaleId }

type FindRoutine = (id: string) => Routine | undefined

const HOME: Screen = { name: 'home' }
export const BASE = import.meta.env.BASE_URL

/** Screens with an address of their own, which search engines can find. The others follow a #. */
const FOLDERS = { metronome: 'metronome', find: 'find-the-note', ear: 'guess-the-chords' } as const
const ROUTINE_FOLDERS: Record<string, string> = { 'warm-up': 'warm-up', 'learn-a-scale': 'scales', speed: 'speed' }
/** Below the folder of the Scales routine. */
const SCALE_FOLDERS = Object.fromEntries(
  SCALES.map(({ id, label }) => [id, `scales/${label.toLowerCase().replaceAll(' ', '-')}`]),
) as Record<ScaleId, string>

const keyOf = <K extends string>(record: Record<K, string>, value: string) =>
  (Object.keys(record) as K[]).find(key => record[key] === value)

export function href(screen: Screen): string {
  switch (screen.name) {
    case 'home':
      return BASE
    case 'settings':
      return `${BASE}#/settings`
    case 'routine':
      return `${BASE}${ROUTINE_FOLDERS[screen.routineId]}/`
    case 'scale':
      return `${BASE}${SCALE_FOLDERS[screen.scale]}/`
    case 'choose':
      return `${BASE}#/choose/${screen.routineId}`
    case 'play':
      return `${BASE}#/play/${screen.routineId}/${screen.item}`
    default:
      return `${BASE}${FOLDERS[screen.name]}/`
  }
}

/** Reads what follows the #. Every screen used to be there, so old links still work. */
function parseHash(hash: string, findRoutine: FindRoutine): Screen {
  const [, name, routineId, item] = hash.split('/')
  if (name === 'settings' || name === 'ear' || name === 'metronome' || name === 'find') return { name }
  const routine = findRoutine(routineId)
  if (!routine) return HOME
  if (name === 'routine' || name === 'choose') return { name, routineId }
  if (name !== 'play' || !/^\d+$/.test(item ?? '') || !routine.items[Number(item)]) return HOME
  return { name, routineId, item: Number(item) }
}

/** Reads an address, falling back to home when it points at something that doesn't exist. */
export function parse({ pathname, hash }: Pick<Location, 'pathname' | 'hash'>, findRoutine: FindRoutine): Screen {
  const folder = pathname.slice(BASE.length).replace(/(\/|\/?index\.html)$/, '')
  if (!folder) return parseHash(hash, findRoutine)
  const name = keyOf(FOLDERS, folder)
  if (name) return { name }
  const scale = keyOf(SCALE_FOLDERS, folder)
  if (scale) return { name: 'scale', scale }
  const routineId = keyOf(ROUTINE_FOLDERS, folder)
  return routineId ? { name: 'routine', routineId } : HOME
}

/** Where a routine opens: Scales at the scale it is in. */
export function routineScreen(routineId: string): Screen {
  const scale = routineId === 'learn-a-scale' && commonKey(store.routine(routineId)!.items)?.scale
  return scale ? { name: 'scale', scale } : { name: 'routine', routineId }
}

const here = () => ({ pathname: location.pathname, hash: location.hash })
let place = $state.raw(typeof location === 'undefined' ? { pathname: BASE, hash: '' } : here())

export const router = {
  get screen(): Screen {
    return parse(place, store.routine)
  },
}

export function go(screen: Screen, { replace = false } = {}) {
  if (replace) history.replaceState(null, '', href(screen))
  else history.pushState(null, '', href(screen))
  place = here()
  if (!replace) void tick().then(() => scrollTo(0, 0))
}

/** Opens links to other screens without loading the page again. */
function followLink(event: MouseEvent) {
  if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const link = (event.target as Element).closest?.('a')
  if (!link || link.origin !== location.origin || !link.pathname.startsWith(BASE)) return
  event.preventDefault()
  go(parse(link, store.routine), { replace: link.href === location.href })
}

/** Follows links and the back button, and gives old links their new address. */
export function startRouter() {
  history.replaceState(history.state, '', href(router.screen))
  place = here()
  addEventListener('popstate', () => (place = here()))
  document.addEventListener('click', followLink)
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
