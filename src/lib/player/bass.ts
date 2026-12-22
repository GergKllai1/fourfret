export interface BassNote {
  midi: number
  buffer: AudioBuffer
  /** Seconds into the recording where the note begins. */
  start: number
}

// Yamaha RBX played with the fingers, by Andrea Biasior for FreePats (CC0). Files are named by MIDI note.
const FILES = import.meta.glob<string>('../../assets/bass/*.mp3', { query: '?url', import: 'default', eager: true })
const RELEASE = 0.05

/** Browsers differ in how much silence they leave in front of a decoded mp3. */
export function soundStart(samples: Float32Array, sampleRate: number): number {
  return Math.max(0, samples.findIndex(s => Math.abs(s) > 0.01)) / sampleRate
}

export const closest = (notes: BassNote[], midi: number): BassNote =>
  notes.reduce((best, note) => (Math.abs(note.midi - midi) < Math.abs(best.midi - midi) ? note : best))

export const loadBass = (ctx: BaseAudioContext): Promise<BassNote[]> =>
  Promise.all(
    Object.entries(FILES).map(async ([path, url]) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`${response.status} for ${url}`)
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      return {
        midi: Number(path.match(/(\d+)\.mp3$/)![1]),
        buffer,
        start: soundStart(buffer.getChannelData(0), buffer.sampleRate),
      }
    }),
  )

export function playBass(
  ctx: BaseAudioContext, out: AudioNode, notes: BassNote[], midi: number, time: number, duration: number,
) {
  const note = closest(notes, midi)
  const source = ctx.createBufferSource()
  const gain = ctx.createGain()
  source.buffer = note.buffer
  source.playbackRate.value = 2 ** ((midi - note.midi) / 12)
  gain.gain.setValueAtTime(1, time + duration - RELEASE / 2)
  gain.gain.linearRampToValueAtTime(0, time + duration + RELEASE / 2)
  source.connect(gain).connect(out)
  source.start(time, note.start)
  source.stop(time + duration + RELEASE)
}
