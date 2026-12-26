import { buildLoop, loopSeconds, PATTERNS, RHYTHMS, type Exercise } from './music/exercises'
import type { Fingering } from './music/routes'
import { MAX_NOTES, type TabNote } from './music/tab'
import { OPEN_STRINGS, SCALES } from './music/scales'

export interface Climb {
  step: number
  everyLoops: number
  target: number
  /** Loops at the target before the exercise ends. */
  lastLoops: number
}

export interface Item {
  id: string
  exercise: Exercise
  /** How many to play at a steady tempo. Null plays until stopped. */
  loops: number | null
  bpm: number
  /** Null keeps the tempo. */
  climb: Climb | null
}

export interface Routine {
  id: string
  name: string
  updatedAt: string
  items: Item[]
}

export interface OwnExercise {
  id: string
  name: string
  updatedAt: string
  notes: TabNote[]
}

export const FRET_COUNTS = [20, 21, 22, 24] as const

export interface Settings {
  maxFret: (typeof FRET_COUNTS)[number]
  noteVolume: number
  clickVolume: number
  /** Four clicks before the first note. */
  countIn: boolean
}

export interface AppData {
  version: 1
  routines: Routine[]
  /** Exercises you wrote. Routines hold copies of them. */
  exercises: OwnExercise[]
  /** Ids of the exercises in each ready-made routine. One that isn't here has the standard ones. */
  chosen: Record<string, string[]>
  fingerings: Fingering[]
  settings: Settings
  /** What was changed in the items of built-in routines, by `routineId/itemId`. */
  lastUsed: Record<string, Partial<Item>>
  /** Id of the routine played last. */
  lastRoutine?: string
}

export const MIN_BPM = 40
export const MAX_BPM = 200
export const clampBpm = (bpm: number): number => Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)))

/** Where an exercise starts until you change it. */
export const START_BPM = 60
export const USUAL_CLIMB: Climb = { step: 5, everyLoops: 2, target: 100, lastLoops: 2 }

/** Every ten BPM faster than this. */
export const targetsAbove = (bpm: number): number[] =>
  Array.from({ length: MAX_BPM / 10 }, (_, i) => (i + 1) * 10).filter(target => target > bpm)
/** Moves a target that isn't faster than the start to the next one that is. */
export const climbFrom = (bpm: number, climb: Climb): Climb =>
  climb.target > bpm ? climb : { ...climb, target: targetsAbove(bpm)[0] ?? MAX_BPM }

export const asExercise = ({ id, name, notes }: OwnExercise): Exercise => ({ kind: 'custom', id, name, notes })

export const emptyData = (): AppData => ({
  version: 1,
  routines: [],
  exercises: [],
  chosen: {},
  fingerings: [],
  settings: {
    maxFret: 20,
    noteVolume: 0.7,
    clickVolume: 0.7,
    countIn: true,
  },
  lastUsed: {},
})

type Fields = Record<string, unknown>

const isObject = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v: unknown): v is string => typeof v === 'string'
const isNumber = (v: unknown, min: number, max: number) => typeof v === 'number' && v >= min && v <= max
const isWhole = (v: unknown, min: number, max: number) => Number.isInteger(v) && isNumber(v, min, max)
const isOneOf = (v: unknown, options: readonly unknown[]) => options.includes(v)
const isDate = (v: unknown) => isText(v) && !Number.isNaN(Date.parse(v))
const isListOf = (v: unknown, check: (entry: unknown) => boolean) => Array.isArray(v) && v.every(check)
const haveUniqueIds = (v: unknown) => Array.isArray(v) && new Set(v.map(e => e.id)).size === v.length

const SCALE_IDS = SCALES.map(s => s.id)
const RANGES = ['oneOctave', 'twoOctaves', 'fullBox']
const ROUTES = ['standard', 'threePerString']

const isTabNote = (v: unknown) =>
  isObject(v) &&
  isWhole(v.string, 0, 3) &&
  isWhole(v.fret, 0, 24) &&
  isWhole(v.ticks, 1, 48) &&
  (v.finger === undefined || isWhole(v.finger, 0, 4)) &&
  (v.rest === undefined || v.rest === true)

const isTab = (v: unknown) =>
  isListOf(v, isTabNote) && (v as TabNote[]).length <= MAX_NOTES && (v as TabNote[]).some(n => !n.rest)

function isExercise(v: unknown): boolean {
  if (!isObject(v)) return false
  if (v.kind === 'custom') {
    return isText(v.id) && isText(v.name) && (v.about === undefined || isText(v.about)) && isTab(v.notes)
  }
  if (!isOneOf(v.subdivision, Object.keys(RHYTHMS))) return false
  if (!isOneOf(v.stay, [undefined, 'beat', 'bar'])) return false
  switch (v.kind) {
    case 'scale':
      return (
        isWhole(v.root, 0, 11) &&
        isOneOf(v.scale, SCALE_IDS) &&
        isOneOf(v.range, RANGES) &&
        isOneOf(v.route, ROUTES) &&
        isOneOf(v.pattern, Object.keys(PATTERNS)) &&
        isOneOf(v.direction, ['upDown', 'up', 'down']) &&
        (v.fingeringId === undefined || isText(v.fingeringId))
      )
    case 'chromatic':
      return isWhole(v.startFret, 1, 24) && Array.isArray(v.order) && v.order.toSorted().join() === '1,2,3,4'
    case 'spider':
    case 'zigzag':
      return isWhole(v.startFret, 1, 24)
    default:
      return isOneOf(v.kind, ['openStrings', 'stringCrossing'])
  }
}

const isClimb = (v: unknown) =>
  isObject(v) &&
  isWhole(v.step, 1, 20) &&
  isWhole(v.everyLoops, 1, 16) &&
  isWhole(v.target, MIN_BPM, MAX_BPM) &&
  isWhole(v.lastLoops, 1, 99)

const isItem = (v: unknown): boolean =>
  isObject(v) &&
  isText(v.id) &&
  isExercise(v.exercise) &&
  (v.loops === null || isWhole(v.loops, 1, 999)) &&
  isWhole(v.bpm, MIN_BPM, MAX_BPM) &&
  (v.climb === null || isClimb(v.climb))

const VALID_ITEM: Item = { id: '', exercise: { kind: 'openStrings', subdivision: 'eighths' }, loops: 1, bpm: 60, climb: null }
const isItemChange = (v: unknown) => isObject(v) && isItem({ ...VALID_ITEM, ...v })

const isOwnExercise = (v: unknown) =>
  isObject(v) && isText(v.id) && isText(v.name) && isDate(v.updatedAt) && isTab(v.notes)

const isRoutine = (v: unknown): boolean =>
  isObject(v) && isText(v.id) && isText(v.name) && isDate(v.updatedAt) && isListOf(v.items, isItem) && haveUniqueIds(v.items)

function isFingering(v: unknown): boolean {
  if (!isObject(v) || !isText(v.id) || !isText(v.name) || !isDate(v.updatedAt)) return false
  if (!isOneOf(v.range, RANGES) || !isOneOf(v.route, ROUTES) || !isWhole(v.rootString, 0, 3)) return false
  const intervals = SCALES.find(s => s.id === v.scale)?.intervals
  if (!intervals || !Array.isArray(v.notes) || v.notes.length < 2) return false
  const rootPitch = OPEN_STRINGS[v.rootString as number]
  return v.notes.every(
    n =>
      isObject(n) &&
      isWhole(n.string, 0, 3) &&
      isWhole(n.offset, -24, 24) &&
      isWhole(n.finger, 0, 4) &&
      intervals.includes((OPEN_STRINGS[n.string as number] + (n.offset as number) - rootPitch + 48) % 12),
  )
}

const isSettings = (v: unknown) =>
  isObject(v) &&
  isOneOf(v.maxFret, FRET_COUNTS) &&
  isNumber(v.noteVolume, 0, 1) &&
  isNumber(v.clickVolume, 0, 1) &&
  typeof v.countIn === 'boolean'

const isAppData = (v: unknown): v is AppData =>
  isObject(v) &&
  v.version === 1 &&
  isListOf(v.routines, isRoutine) &&
  haveUniqueIds(v.routines) &&
  isListOf(v.exercises, isOwnExercise) &&
  haveUniqueIds(v.exercises) &&
  isObject(v.chosen) &&
  Object.values(v.chosen).every(ids => isListOf(ids, isText)) &&
  isListOf(v.fingerings, isFingering) &&
  haveUniqueIds(v.fingerings) &&
  isSettings(v.settings) &&
  isObject(v.lastUsed) &&
  Object.values(v.lastUsed).every(isItemChange) &&
  (v.lastRoutine === undefined || isText(v.lastRoutine))

/** Reads what older versions saved. Exercises used to end after a number of minutes, settings held a tempo, and there was a reverse gallop. */
function upgrade(data: any) {
  data.exercises ??= []
  data.chosen ??= data.warmUp ? { 'warm-up': data.warmUp } : {}
  delete data.warmUp
  const { bpm: _, climb: __, speedUp: ___, ...settings } = data.settings ?? {}
  data.settings = { ...emptyData().settings, ...settings }
  for (const item of [...data.routines.flatMap((r: any) => r.items), ...Object.values<any>(data.lastUsed)]) {
    if (item.exercise?.subdivision === 'reverseGallop') item.exercise.subdivision = 'gallop'
    if (item.climb) item.climb = { lastLoops: 2, ...item.climb }
    if (item.minutes === undefined) continue
    item.loops = Math.max(1, Math.round((item.minutes * 60) / loopSeconds(buildLoop(item.exercise, 24, []), item.bpm)))
    delete item.minutes
  }
  return data
}

/** Reads saved or exported data, or returns null when any part of it is invalid. */
export function parseData(raw: string): AppData | null {
  try {
    const data: unknown = upgrade(JSON.parse(raw))
    return isAppData(data) ? data : null
  } catch {
    return null
  }
}

function mergeById<T extends { id: string; updatedAt: string }>(current: T[], imported: T[]): T[] {
  const kept = current.map(entry => {
    const other = imported.find(e => e.id === entry.id)
    return other && Date.parse(other.updatedAt) > Date.parse(entry.updatedAt) ? other : entry
  })
  return [...kept, ...imported.filter(e => !current.some(c => c.id === e.id))]
}

/** Adds what you made to what is here. Settings and changes to the ready-made routines are replaced. */
export const mergeImport = (current: AppData, imported: AppData): AppData => ({
  ...imported,
  routines: mergeById(current.routines, imported.routines),
  exercises: mergeById(current.exercises, imported.exercises),
  fingerings: mergeById(current.fingerings, imported.fingerings),
  lastRoutine: imported.lastRoutine ?? current.lastRoutine,
})
