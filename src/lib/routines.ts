import type { Climb, Item } from './data'
import { buildLoop, loopSeconds, type Exercise, type Subdivision } from './music/exercises'
import type { Fingering } from './music/routes'
import type { ScaleId } from './music/scales'

export interface Key {
  root: number
  scale: ScaleId
}

export interface Tempo {
  bpm: number
  speedUp: boolean
}

export function defaultLoops(exercise: Exercise): number {
  const seconds = loopSeconds(buildLoop(exercise, 24, []), 60)
  return seconds > 20 ? 5 : seconds > 8 ? 10 : 20
}

/** Playing time without the count-in, or null when it only ends by hand. */
export function itemSeconds({ exercise, bpm, climb, loops }: Item, maxFret: number, fingerings: Fingering[]): number | null {
  const loop = buildLoop(exercise, maxFret, fingerings)
  if (!climb) return loops && loops * loopSeconds(loop, bpm)
  let seconds = 0
  let tempo = bpm
  for (; tempo < climb.target; tempo = Math.min(climb.target, tempo + climb.step)) {
    seconds += climb.everyLoops * loopSeconds(loop, tempo)
  }
  return seconds + climb.lastLoops * loopSeconds(loop, tempo)
}

export function lengthText(seconds: (number | null)[]): string {
  if (seconds.includes(null)) return 'Until you stop'
  return `${Math.max(1, Math.round(seconds.reduce<number>((sum, s) => sum + s!, 0) / 60))} min`
}

/** What the exercises of a routine have in common, with null where they differ. */
export type Common<T> = { [K in keyof T]: T[K] | null }

const common = <T>(values: T[]): T | null => (values.every(v => v === values[0]) ? values[0] : null)

/** Null when there are no scales. */
export function commonKey(items: Item[]): Common<Key> | null {
  const scales = items.map(i => i.exercise).filter(e => e.kind === 'scale')
  if (!scales.length) return null
  return { root: common(scales.map(s => s.root)), scale: common(scales.map(s => s.scale)) }
}

/** Null when the exercises differ. */
export const commonRhythm = (items: Item[]): Subdivision | null =>
  common(items.map(({ exercise: e }) => (e.kind === 'custom' ? null : e.subdivision)))

/** Null when there are no exercises. */
export function commonTempo(items: Item[]): Common<Tempo> | null {
  if (!items.length) return null
  return { bpm: common(items.map(i => i.bpm)), speedUp: common(items.map(i => !!i.climb)) }
}

/** Null unless every exercise speeds up. */
export function commonClimb(items: Item[]): Common<Climb> | null {
  const climbs = items.flatMap(i => i.climb ?? [])
  if (!climbs.length || climbs.length < items.length) return null
  return {
    step: common(climbs.map(c => c.step)),
    everyLoops: common(climbs.map(c => c.everyLoops)),
    target: common(climbs.map(c => c.target)),
    lastLoops: common(climbs.map(c => c.lastLoops)),
  }
}

/** Choices for a menu, including a current value that isn't one of them. */
export const withCurrent = (options: number[], current: number): number[] =>
  [...new Set([...options, current])].sort((a, b) => a - b)
