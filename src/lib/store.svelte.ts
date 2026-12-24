import { builtins, choicesFor, newItem, readyMade, type Choice } from './builtins'
import { asExercise, emptyData, mergeImport, parseData, USUAL_CLIMB, type Climb, type Item, type OwnExercise, type Routine, type Settings } from './data'
import { buildLoop, placeScale, type Exercise, type Subdivision } from './music/exercises'
import type { Fingering } from './music/routes'
import { commonClimb, commonKey, commonTempo, itemSeconds, type Common, type Key, type Tempo } from './routines'

const KEY = 'fourfret'
const NOT_SAVED = 'Changes can’t be saved in this browser. Export them to keep them.'
const UNREADABLE = 'Your saved data couldn’t be read, so Fourfret started fresh.'

type AppStorage = Pick<Storage, 'getItem' | 'setItem'> | null

const now = () => new Date().toISOString()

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

  const isBuiltin = (id: string) => !!readyMade(id)
  /** Gives an exercise back what tells it apart from the others in its ready-made routine. */
  function withFixed(routineId: string, original: Item, item: Item): Item {
    const routine = readyMade(routineId)
    if (!routine?.fixedShape || original.exercise.kind !== 'scale' || item.exercise.kind !== 'scale') return item
    const { range, pattern } = original.exercise
    const { scale } = routine.fixedScale ? original.exercise : item.exercise
    return { ...item, exercise: { ...item.exercise, range, pattern, scale } }
  }
  /** Gives the exercise of a ready-made routine back the root and scale it was saved with. */
  function inOwnKey(routineId: string, item: Item): Item {
    const saved = isBuiltin(routineId) && findRoutine(routineId)!.items.find(i => i.id === item.id)?.exercise
    if (!saved || saved.kind !== 'scale' || item.exercise.kind !== 'scale') return item
    return { ...item, exercise: { ...item.exercise, root: saved.root, scale: saved.scale } }
  }
  const lastUsed = (routineId: string, item: Item): Item =>
    withFixed(routineId, item, { ...item, ...data.lastUsed[`${routineId}/${item.id}`] })
  const withLastUsed = (routine: Routine): Routine => ({
    ...routine,
    items: routine.items.map(item => lastUsed(routine.id, item)),
  })
  const allRoutines = () => [...builtins(data).map(withLastUsed), ...data.routines]
  const findRoutine = (id: string) => allRoutines().find(r => r.id === id)

  function put<T extends { id: string }>(list: T[], entry: T) {
    const index = list.findIndex(e => e.id === entry.id)
    if (index === -1) list.push(entry)
    else list[index] = entry
  }

  function updateItems(routineId: string, items: Item[]) {
    const routine = data.routines.find(r => r.id === routineId)
    const originals = choicesFor(routineId, data).map(c => c.item)
    for (const item of items) {
      const original = originals.find(i => i.id === item.id)
      if (routine) put(routine.items, item)
      else if (original) data.lastUsed[`${routineId}/${item.id}`] = changes(original, item)
    }
    if (routine) routine.updatedAt = now()
    save()
  }

  /** Only what differs, so the rest keeps following the original. */
  const changes = (original: Item, item: Item): Partial<Item> =>
    Object.fromEntries(
      Object.entries(item).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(original[k as keyof Item])),
    )

  function inKey(item: Item, key: Partial<Common<Key>>): Item {
    if (item.exercise.kind !== 'scale') return item
    const exercise = { ...item.exercise, root: key.root ?? item.exercise.root, scale: key.scale ?? item.exercise.scale }
    const fits = placeScale(exercise, data.settings.maxFret, data.fingerings).exercise.root === exercise.root
    if (!fits) delete exercise.fingeringId
    return { ...item, exercise }
  }
  function inTempo(item: Item, { bpm, speedUp }: Partial<Common<Tempo>>, usual: Climb | null): Item {
    const climb = speedUp ? (item.climb ?? { ...(usual ?? USUAL_CLIMB) }) : null
    return { ...item, bpm: bpm ?? item.bpm, climb: typeof speedUp === 'boolean' ? climb : item.climb }
  }
  function inClimb(item: Item, change: Partial<Common<Climb>>): Item {
    const known = Object.fromEntries(Object.entries(change).filter(([, value]) => value !== null))
    return { ...item, climb: item.climb && { ...item.climb, ...known } }
  }
  /** Gives an exercise the key and tempo that the others share. */
  const matching = (item: Item, others: Item[], usual: Climb | null = null): Item =>
    inKey(inClimb(inTempo(item, commonTempo(others) ?? {}, usual), commonClimb(others) ?? {}), commonKey(others) ?? {})

  /** What a ready-made routine can hold. Those that aren't in it yet match the ones that are. */
  function choices(routineId: string): Choice[] {
    const originals = choicesFor(routineId, data)
    const all = originals.map(c => ({ ...c, item: lastUsed(routineId, c.item) }))
    const chosen = all.filter(c => c.chosen).map(c => c.item)
    const usualLoops = (item: Item) => usualClimb(routineId, item.id).everyLoops
    const keepLoops = chosen.length > 0 && chosen.every(i => i.climb?.everyLoops === usualLoops(i))
    return all.map((c, i) => {
      if (c.chosen) return c
      const original = originals[i].item
      const item = withFixed(routineId, original, matching(c.item, chosen, original.climb))
      return { ...c, item: keepLoops ? inClimb(item, { everyLoops: c.item.climb?.everyLoops ?? usualLoops(item) }) : item }
    })
  }

  /** The exercises of a routine, with those that could still be added to a ready-made one. */
  const allItems = (routineId: string): Item[] =>
    isBuiltin(routineId) ? choices(routineId).map(c => c.item) : findRoutine(routineId)!.items

  /** How an exercise speeds up when nothing was changed. */
  const usualClimb = (routineId: string, id: string): Climb =>
    choicesFor(routineId, data).find(c => c.item.id === id)?.item.climb ?? USUAL_CLIMB

  function saveRoutine(routine: Routine) {
    put(data.routines, { ...routine, updatedAt: now() })
    save()
  }

  function withoutFingering<T extends Partial<Item>>(item: T, id: string): T {
    if (item.exercise?.kind !== 'scale' || item.exercise.fingeringId !== id) return item
    const { fingeringId: _, ...exercise } = item.exercise
    return { ...item, exercise }
  }

  return {
    get data() { return data },
    get notice() { return notice },
    get routines() { return allRoutines() },
    /** The routine played last, or Warm-up when that one is gone or empty. Undefined when both are. */
    get lastRoutine() {
      return [data.lastRoutine, 'warm-up'].map(id => (id ? findRoutine(id) : undefined)).find(r => r?.items.length)
    },
    played(routineId: string) {
      if (data.lastRoutine === routineId) return
      data.lastRoutine = routineId
      save()
    },
    routine: findRoutine,
    isBuiltin,
    choices,
    usualClimb,
    /** The exercise as played on this bass. */
    loop: (exercise: Exercise) => buildLoop(exercise, data.settings.maxFret, data.fingerings),
    /** See `itemSeconds`. */
    seconds: (item: Item) => itemSeconds(item, data.settings.maxFret, data.fingerings),

    dismissNotice() {
      notice = null
    },
    /** Picks up changes from another tab, unless this one has changes that couldn't be saved. */
    reload() {
      if (notice !== NOT_SAVED) data = load()
    },
    saveRoutine,
    /** Adds an exercise at the end of your own routine. */
    addItem(routineId: string, exercise: Exercise): Item {
      const routine = findRoutine(routineId)!
      const item = matching(newItem(crypto.randomUUID(), exercise), routine.items)
      saveRoutine({ ...routine, items: [...routine.items, item] })
      return item
    },
    updateItem: (routineId: string, item: Item) => updateItems(routineId, [inOwnKey(routineId, item)]),
    /** Moves every scale in a routine to another key, or only to another root when its scales are fixed. */
    setKey(routineId: string, key: Partial<Key>) {
      const change = readyMade(routineId)?.fixedScale ? { root: key.root } : key
      updateItems(routineId, allItems(routineId).map(i => inKey(i, change)))
    },
    setRhythm(routineId: string, subdivision: Subdivision) {
      const inRhythm = (i: Item): Item => (i.exercise.kind === 'custom' ? i : { ...i, exercise: { ...i.exercise, subdivision } })
      updateItems(routineId, allItems(routineId).map(inRhythm))
    },
    /** Sets every exercise in a routine to another tempo, or makes them all speed up or not. */
    setTempo(routineId: string, tempo: Partial<Tempo>) {
      updateItems(routineId, allItems(routineId).map(i => inTempo(i, tempo, usualClimb(routineId, i.id))))
    },
    /** Changes how the exercises in a routine speed up. */
    setClimb(routineId: string, change: Partial<Climb>) {
      updateItems(routineId, allItems(routineId).map(i => inClimb(i, change)))
    },
    copyRoutine(id: string): Routine {
      const source = $state.snapshot(findRoutine(id)) as Routine
      const copy: Routine = {
        id: crypto.randomUUID(),
        name: `${source.name} (copy)`,
        updatedAt: now(),
        items: source.items.map(item => ({ ...item, id: crypto.randomUUID() })),
      }
      data.routines.push(copy)
      save()
      return copy
    },
    deleteRoutine(id: string) {
      data.routines = data.routines.filter(r => r.id !== id)
      save()
    },
    /** Adds an exercise to a ready-made routine, or takes it out. */
    choose(routineId: string, id: string, chosen: boolean) {
      const all = choices(routineId)
      data.chosen[routineId] = all.filter(c => (c.item.id === id ? chosen : c.chosen)).map(c => c.item.id)
      // Also those that are out, so the key and tempo survive taking out the last one.
      updateItems(routineId, all.map(c => c.item))
    },
    /** Also updates the routines that use it. */
    saveExercise(own: OwnExercise) {
      put(data.exercises, { ...own, updatedAt: now() })
      for (const routine of data.routines) {
        for (const item of routine.items) {
          if (item.exercise.kind === 'custom' && item.exercise.id === own.id) item.exercise = asExercise(own)
        }
      }
      save()
    },
    /** Also takes it out of every routine. */
    deleteExercise(id: string) {
      data.exercises = data.exercises.filter(e => e.id !== id)
      for (const routine of data.routines) {
        routine.items = routine.items.filter(i => i.exercise.kind !== 'custom' || i.exercise.id !== id)
      }
      for (const [routineId, ids] of Object.entries(data.chosen)) data.chosen[routineId] = ids.filter(i => i !== id)
      for (const key of Object.keys(data.lastUsed)) if (key.endsWith(`/${id}`)) delete data.lastUsed[key]
      save()
    },
    saveFingering(fingering: Fingering) {
      put(data.fingerings, { ...fingering, updatedAt: now() })
      save()
    },
    deleteFingering(id: string) {
      data.fingerings = data.fingerings.filter(f => f.id !== id)
      for (const routine of data.routines) routine.items = routine.items.map(i => withoutFingering(i, id))
      for (const [key, item] of Object.entries(data.lastUsed)) data.lastUsed[key] = withoutFingering(item, id)
      save()
    },
    updateSettings(settings: Partial<Settings>) {
      data.settings = { ...data.settings, ...settings }
      save()
    },
    exportJson: (): string => JSON.stringify(data, null, 2),
    importJson(raw: string): boolean {
      const imported = parseData(raw)
      if (!imported) return false
      data = mergeImport(data, imported)
      save()
      return true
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
