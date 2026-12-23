import type { Item } from './data'
import { buildLoop, loopSeconds, type Exercise } from './music/exercises'
import type { Fingering } from './music/routes'
import type { ScaleId } from './music/scales'

export interface Key {
  root: number
  scale: ScaleId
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

/** The key of all scales together, with null where they differ. Null when there are no scales. */
export function commonKey(items: Item[]): { root: number | null; scale: ScaleId | null } | null {
  const scales = items.map(i => i.exercise).filter(e => e.kind === 'scale')
  if (!scales.length) return null
  const [{ root, scale }] = scales
  return {
    root: scales.every(s => s.root === root) ? root : null,
    scale: scales.every(s => s.scale === scale) ? scale : null,
  }
}

/** Choices for a menu, including a current value that isn't one of them. */
export const withCurrent = (options: number[], current: number): number[] =>
  [...new Set([...options, current])].sort((a, b) => a - b)
