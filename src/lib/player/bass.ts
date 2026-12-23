import { loadRecordings } from './recordings'

// Yamaha RBX played with the fingers, by Andrea Biasior for FreePats (CC0). Files are named by MIDI note.
const FILES = import.meta.glob<string>('../../assets/bass/*.mp3', { query: '?url', import: 'default', eager: true })

export const loadBass = (ctx: BaseAudioContext) => loadRecordings(ctx, FILES)
