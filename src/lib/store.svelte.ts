import { BUILTINS, builtins, warmUpChoices } from './builtins'
import { emptyData, mergeImport, parseData, type Item, type OwnExercise, type Routine, type Settings } from './data'
import { placeScale } from './music/exercises'
import type { Fingering } from './music/routes'
import type { Key } from './routines'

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

  const isBuiltin = (id: string) => BUILTINS.some(r => r.id === id)
  const lastUsed = (routineId: string, item: Item): Item => ({ ...item, ...data.lastUsed[`${routineId}/${item.id}`] })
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

  function updateItem(routineId: string, item: Item) {
    const routine = data.routines.find(r => r.id === routineId)
    if (routine) {
      put(routine.items, item)
      routine.updatedAt = now()
    } else {
      const original = builtins(data).find(r => r.id === routineId)?.items.find(i => i.id === item.id)
      if (original) data.lastUsed[`${routineId}/${item.id}`] = changes(original, item)
    }
    save()
  }

  /** Only what differs, so the rest keeps following the default settings. */
  const changes = (original: Item, item: Item): Partial<Item> =>
    Object.fromEntries(
      Object.entries(item).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(original[k as keyof Item])),
    )

  function withoutFingering<T extends Partial<Item>>(item: T, id: string): T {
    if (item.exercise?.kind !== 'scale' || item.exercise.fingeringId !== id) return item
    const { fingeringId: _, ...exercise } = item.exercise
    return { ...item, exercise }
  }

  return {
    get data() { return data },
    get notice() { return notice },
    get routines() { return allRoutines() },
    routine: findRoutine,
    isBuiltin,
    get warmUpChoices() { return warmUpChoices(data).map(c => ({ ...c, item: lastUsed('warm-up', c.item) })) },

    dismissNotice() {
      notice = null
    },
    /** Picks up changes from another tab, unless this one has changes that couldn't be saved. */
    reload() {
      if (notice !== NOT_SAVED) data = load()
    },
    saveRoutine(routine: Routine) {
      put(data.routines, { ...routine, updatedAt: now() })
      save()
    },
    updateItem,
    /** Moves every scale in a routine to another key. */
    setKey(routineId: string, key: Partial<Key>) {
      for (const item of findRoutine(routineId)!.items) {
        if (item.exercise.kind !== 'scale') continue
        const exercise = { ...item.exercise, ...key }
        const fits = placeScale(exercise, data.settings.maxFret, data.fingerings).exercise.root === exercise.root
        if (!fits) delete exercise.fingeringId
        updateItem(routineId, { ...item, exercise })
      }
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
    chooseWarmUp(id: string, chosen: boolean) {
      const ids = warmUpChoices(data).filter(c => c.chosen && c.item.id !== id).map(c => c.item.id)
      data.warmUp = chosen ? [...ids, id] : ids
      save()
    },
    /** Also updates the routines that use it. */
    saveExercise({ id, name, notes }: OwnExercise) {
      put(data.exercises, { id, name, notes, updatedAt: now() })
      for (const routine of data.routines) {
        for (const item of routine.items) {
          if (item.exercise.kind === 'custom' && item.exercise.id === id) item.exercise = { kind: 'custom', id, name, notes }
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
