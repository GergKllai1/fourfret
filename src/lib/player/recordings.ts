export interface Recording {
  midi: number
  buffer: AudioBuffer
  /** Seconds into the recording where the note begins. */
  start: number
}

const RELEASE = 0.05

/** Browsers differ in how much silence they leave in front of a decoded mp3. */
export function soundStart(samples: Float32Array, sampleRate: number): number {
  return Math.max(0, samples.findIndex(s => Math.abs(s) > 0.01)) / sampleRate
}

/** From recordings in rising order. Of two equally close it takes the higher: shifted down, a recording lasts longer. */
export const closest = (recordings: Recording[], midi: number): Recording =>
  recordings.reduce((best, r) => (Math.abs(r.midi - midi) <= Math.abs(best.midi - midi) ? r : best))

/** Loads the files of a URL glob, each named by its MIDI note. */
export const loadRecordings = (ctx: BaseAudioContext, files: Record<string, string>): Promise<Recording[]> =>
  Promise.all(
    Object.entries(files).map(async ([path, url]) => {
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

export function playRecording(
  ctx: BaseAudioContext, out: AudioNode, recordings: Recording[], midi: number, time: number, duration: number,
) {
  const recording = closest(recordings, midi)
  const source = ctx.createBufferSource()
  const gain = ctx.createGain()
  source.buffer = recording.buffer
  source.playbackRate.value = 2 ** ((midi - recording.midi) / 12)
  gain.gain.setValueAtTime(1, time + duration - RELEASE / 2)
  gain.gain.linearRampToValueAtTime(0, time + duration + RELEASE / 2)
  source.connect(gain).connect(out)
  source.start(time, recording.start)
  source.stop(time + duration + RELEASE)
}
