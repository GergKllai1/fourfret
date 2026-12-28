import { builtins, choicesFor, readyMade, type Choice } from './builtins'
import { type Climb, climbFrom, emptyData, type Item, parseData, type Routine, type Settings, USUAL_CLIMB } from './data'
import { buildLoop, type Exercise, type Subdivision } from './music/exercises'
import { commonKey, commonTempo, itemSeconds, type Common, type Key, type Tempo } from './routines'

const KEY = 'fourfret'
const NOT_SAVED = 'Changes can’t be saved in this browser.'
const UNREADABLE = 'Your saved data couldn’t be read, so Fourfret started fresh.'

type AppStorage = Pick<Storage, 'getItem' | 'setItem'> | null

export function createStore(storage: AppStorage) {
  let notice = $state<string | null>(null)
  let data = $state(load())

  function load() {
    let raw: string | null = null
    try {
      raw = storage?.getItem(KEY) ?? null
    } catch {
      return emptyData()
    }
    if (raw === null) return emptyData()
    const parsed = parseData(raw)
    if (parsed) return parsed
    notice = UNREADABLE
    try {
      storage?.setItem(`${KEY}-broken`, raw)
    } catch {
      notice = NOT_SAVED
    }
    return emptyData()
  }

  function save() {
    try {
      if (!storage) throw new Error('No storage')
      storage.setItem(KEY, JSON.stringify(data))
      if (notice === NOT_SAVED) notice = null
    } catch {
      notice = NOT_SAVED
    }
  }

  const climbing = (item: Item): Item => (item.climb ? { ...item, climb: climbFrom(item.bpm, item.climb) } : item)
  /** Of what was saved, only the parts that can still be changed: earlier versions could change more. */
  function lastUsed(routineId: string, original: Item): Item {
    const { exercise, climb, bpm = original.bpm, loops = original.loops } = data.lastUsed[`${routineId}/${original.id}`] ?? {}
    const item = { ...original, bpm, loops, exercise: { ...original.exercise } }
    if (item.exercise.kind === 'scale' && exercise?.kind === 'scale') {
      item.exercise.root = exercise.root
      item.exercise.scale = exercise.scale
    }
    if (readyMade(routineId)?.rhythms && item.exercise.kind !== 'custom' && exercise && exercise.kind !== 'custom') {
      item.exercise.subdivision = exercise.subdivision
    }
    if (climb !== undefined) {
      const usual = original.climb ?? USUAL_CLIMB
      item.climb = climb && { ...usual, ...climb, lastLoops: usual.lastLoops }
    }
    return climbing(item)
  }
  const allRoutines = (): Routine[] =>
    builtins(data.chosen).map(r => ({ ...r, items: r.items.map(item => lastUsed(r.id, item)) }))
  const order = (routineId: string): string[] =>
    builtins(data.chosen).find(r => r.id === routineId)!.items.map(i => i.id)
  const findRoutine = (id: string) => allRoutines().find(r => r.id === id)

  function updateItems(routineId: string, items: Item[]) {
    const originals = choicesFor(routineId, data.chosen).map(c => c.item)
    for (const item of items) {
      data.lastUsed[`${routineId}/${item.id}`] = changes(originals.find(i => i.id === item.id)!, item)
    }
    save()
  }

  /** Only what differs, so the rest keeps following the original. */
  const changes = (original: Item, item: Item): Partial<Item> =>
    Object.fromEntries(
      Object.entries(item).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(original[k as keyof Item])),
    )

  const inKey = (item: Item, key: Partial<Common<Key>>): Item =>
    item.exercise.kind !== 'scale'
      ? item
      : { ...item, exercise: { ...item.exercise, root: key.root ?? item.exercise.root, scale: key.scale ?? item.exercise.scale } }
  function inTempo(item: Item, tempo: Partial<Common<Tempo>>, usual: Climb): Item {
    const { bpm, speedUp, step, everyLoops, target, loops } = tempo
    const climb = speedUp === true ? (item.climb ?? usual) : speedUp === false ? null : item.climb
    return {
      ...item,
      bpm: bpm ?? item.bpm,
      loops: loops == null ? item.loops : loops || null,
      climb: climb && {
        ...climb,
        step: step ?? climb.step,
        everyLoops: everyLoops ?? climb.everyLoops,
        target: target ?? climb.target,
      },
    }
  }

  /**
   * What a routine can hold. Those that aren't in it yet get the key and tempo that the others share,
   * but keep their own number of loops, which depends on how long one takes.
   */
  function choices(routineId: string): Choice[] {
    const all = choicesFor(routineId, data.chosen).map(c => ({ ...c, item: lastUsed(routineId, c.item) }))
    const chosen = all.filter(c => c.chosen).map(c => c.item)
    const key = commonKey(chosen) ?? {}
    const tempo = { ...commonTempo(chosen), everyLoops: null, loops: null }
    return all.map(c =>
      c.chosen ? c : { ...c, item: climbing(inKey(inTempo(c.item, tempo, usualClimb(routineId, c.item.id)), key)) },
    )
  }

  /** How an exercise speeds up when nothing was changed. */
  const usualClimb = (routineId: string, id: string): Climb =>
    choicesFor(routineId, data.chosen).find(c => c.item.id === id)?.item.climb ?? USUAL_CLIMB

  /** Also changes the exercises that could still be added. */
  const updateAll = (routineId: string, change: (item: Item) => Item) =>
    updateItems(routineId, choices(routineId).map(c => change(c.item)))

  return {
    get data() { return data },
    get notice() { return notice },
    get routines() { return allRoutines() },
    routine: findRoutine,
    choices,
    usualClimb,
    /** The exercise as played on this bass. */
    loop: (exercise: Exercise) => buildLoop(exercise, data.settings.maxFret),
    /** See `itemSeconds`. */
    seconds: (item: Item) => itemSeconds(item, data.settings.maxFret),

    dismissNotice() {
      notice = null
    },
    /** Picks up changes from another tab, unless this one has changes that couldn't be saved. */
    reload() {
      if (notice !== NOT_SAVED) data = load()
    },
    updateItem: (routineId: string, item: Item) => updateItems(routineId, [item]),
    /** Moves every scale in a routine to another key. */
    setKey(routineId: string, key: Partial<Key>) {
      updateAll(routineId, i => inKey(i, key))
    },
    setRhythm(routineId: string, subdivision: Subdivision) {
      updateAll(routineId, i => (i.exercise.kind === 'custom' ? i : { ...i, exercise: { ...i.exercise, subdivision } }))
    },
    /** Sets every exercise in a routine to another tempo, or another way of speeding up. See `choices` for those that aren't in it. */
    setTempo(routineId: string, tempo: Partial<Tempo>) {
      const others = { ...tempo, everyLoops: null, loops: null }
      updateItems(
        routineId,
        choices(routineId).map(c => inTempo(c.item, c.chosen ? tempo : others, usualClimb(routineId, c.item.id))),
      )
    },
    /** Adds an exercise to the end of a routine, or takes it out. */
    choose(routineId: string, id: string, chosen: boolean) {
      const all = choices(routineId)
      const others = order(routineId).filter(other => other !== id)
      data.chosen[routineId] = chosen ? [...others, id] : others
      // Also those that are out, so the key and tempo survive taking out the last one.
      updateItems(routineId, all.map(c => c.item))
    },
    /** Moves an exercise to another place in its routine. */
    move(routineId: string, from: number, to: number) {
      const ids = order(routineId)
      ids.splice(to, 0, ...ids.splice(from, 1))
      data.chosen[routineId] = ids
      save()
    },
    updateSettings(settings: Partial<Settings>) {
      data.settings = { ...data.settings, ...settings }
      save()
    },
  }
}

function browserStorage(): AppStorage {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export const store = createStore(browserStorage())

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === KEY) store.reload()
  })
  // A page restored from the back/forward cache has missed those events.
  window.addEventListener('pageshow', event => {
    if (event.persisted) store.reload()
  })
  void navigator.storage?.persist?.().catch(() => {})
}
