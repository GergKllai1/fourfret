import type { Chord, ChordType } from '../ear/loops'
import { loadRecordings, playRecording, type Recording } from './recordings'

// Clean: FreePats electric-guitar-FSBS clean (CC0).
const CLEAN = import.meta.glob<string>('../../assets/guitar/clean/*.mp3', { query: '?url', import: 'default', eager: true })
// Distorted power chords: FreePats FSBS direct (CC0) and Guitar-TECHS (CC BY 4.0) through a simulated amp.
const POWER = import.meta.glob<string>('../../assets/guitar/power/*.mp3', { query: '?url', import: 'default', eager: true })

const LOWEST_ROOT = 40
const STRING_DELAY = 0.022

export interface Guitar { clean: Recording[]; power: Recording[] }

export const loadGuitar = async (ctx: BaseAudioContext): Promise<Guitar> => {
  const [clean, power] = await Promise.all([loadRecordings(ctx, CLEAN), loadRecordings(ctx, POWER)])
  return { clean, power }
}

const THIRD_AND_SEVENTH: Record<Exclude<ChordType, 'power'>, [number, number]> = {
  major: [16, 12], minor: [15, 12], seventh: [16, 10],
}

/** The MIDI notes of a chord, lowest first. A power chord is only its root, as its recording holds the rest. */
export function voicing({ root, type }: Chord): number[] {
  const low = LOWEST_ROOT + (root - LOWEST_ROOT % 12 + 12) % 12
  if (type === 'power') return [low]
  const [third, seventh] = THIRD_AND_SEVENTH[type]
  const steps = [0, 7, seventh, third, 19]
  if (low <= 44) steps.push(24)
  return steps.map(step => low + step)
}

export function playChord(
  ctx: BaseAudioContext, out: AudioNode, guitar: Guitar, chord: Chord, time: number, duration: number,
) {
  const recordings = chord.type === 'power' ? guitar.power : guitar.clean
  voicing(chord).forEach((midi, string) => {
    const delay = string * STRING_DELAY
    playRecording(ctx, out, recordings, midi, time + delay, duration - delay)
  })
}
