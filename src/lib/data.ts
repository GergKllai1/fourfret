import { RHYTHMS, type Exercise } from './music/exercises'
import { SCALES } from './music/scales'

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
  items: Item[]
}

export const FRET_COUNTS = [20, 21, 22, 24] as const

export interface Settings {
  maxFret: (typeof FRET_COUNTS)[number]
  noteVolume: number
  clickVolume: number
  /** Four clicks before the first note. */
  countIn: boolean
}

/** Routines, exercises and fingerings made in earlier versions are saved along with this, unused. */
export interface AppData {
  version: 1
  /** Ids of the exercises in each routine, in playing order. One that isn't here has the standard ones. */
  chosen: Record<string, string[]>
  settings: Settings
  /** What was changed in the exercises, by `routineId/itemId`. */
  lastUsed: Record<string, Partial<Item>>
}

export const MIN_BPM = 40
export const MAX_BPM = 200
export const clampBpm = (bpm: number): number => Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)))

/** Where an exercise starts until you change it. */
export const START_BPM = 60
export const USUAL_CLIMB: Climb = { step: 5, everyLoops: 2, target: 100, lastLoops: 2 }

export const STEPS = [2, 5, 10]
export const EVERY_LOOPS = [1, 2, 4, 8]
export const LOOPS = [2, 5, 10, 20, 40]

/** Every ten BPM faster than this. */
export const targetsAbove = (bpm: number): number[] =>
  Array.from({ length: MAX_BPM / 10 }, (_, i) => (i + 1) * 10).filter(target => target > bpm)
/** Moves a target that isn't faster than the start to the next one that is. */
export const climbFrom = (bpm: number, climb: Climb): Climb =>
  climb.target > bpm ? climb : { ...climb, target: targetsAbove(bpm)[0] ?? MAX_BPM }

export const emptyData = (): AppData => ({
  version: 1,
  chosen: {},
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
const isListOf = (v: unknown, check: (entry: unknown) => boolean) => Array.isArray(v) && v.every(check)

const SCALE_IDS = SCALES.map(s => s.id)

/** Only the parts that are read back, see `lastUsed` in the store. */
const isChangedExercise = (v: unknown) =>
  isObject(v) &&
  (v.kind !== 'scale' || (isWhole(v.root, 0, 11) && isOneOf(v.scale, SCALE_IDS))) &&
  (v.kind === 'custom' || isOneOf(v.subdivision, Object.keys(RHYTHMS)))

const isClimbChange = (v: unknown) =>
  isObject(v) &&
  (v.step === undefined || isWhole(v.step, 1, 20)) &&
  (v.everyLoops === undefined || isWhole(v.everyLoops, 1, 16)) &&
  isWhole(v.target, MIN_BPM, MAX_BPM)

const isItemChange = (v: unknown) =>
  isObject(v) &&
  (v.bpm === undefined || isWhole(v.bpm, MIN_BPM, MAX_BPM)) &&
  (v.loops === undefined || v.loops === null || isWhole(v.loops, 1, 999)) &&
  (v.climb === undefined || v.climb === null || isClimbChange(v.climb)) &&
  (v.exercise === undefined || isChangedExercise(v.exercise))

const isSettings = (v: unknown) =>
  isObject(v) &&
  isOneOf(v.maxFret, FRET_COUNTS) &&
  isNumber(v.noteVolume, 0, 1) &&
  isNumber(v.clickVolume, 0, 1) &&
  typeof v.countIn === 'boolean'

const isAppData = (v: unknown): v is AppData =>
  isObject(v) &&
  v.version === 1 &&
  isObject(v.chosen) &&
  Object.values(v.chosen).every(ids => isListOf(ids, isText)) &&
  isSettings(v.settings) &&
  isObject(v.lastUsed) &&
  Object.values(v.lastUsed).every(isItemChange)

/** Reads what older versions saved: only the warm-up could be chosen, and there was a reverse gallop. */
function upgrade(data: any) {
  data.chosen ??= data.warmUp ? { 'warm-up': data.warmUp } : {}
  data.settings = { ...emptyData().settings, ...data.settings }
  for (const { exercise } of Object.values<any>(data.lastUsed)) {
    if (exercise?.subdivision === 'reverseGallop') exercise.subdivision = 'gallop'
  }
  return data
}

/** Reads saved data, or returns null when any part of it is invalid. */
export function parseData(raw: string): AppData | null {
  try {
    const data: unknown = upgrade(JSON.parse(raw))
    return isAppData(data) ? data : null
  } catch {
    return null
  }
}
