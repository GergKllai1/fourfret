import { formula, SCALES } from './music/scales'
import type { Screen } from './router.svelte'

/** A screen that search engines can find, with what they show. */
export interface Page {
  screen: Screen
  name: string
  title: string
  description: string
}

export const PAGES: Page[] = [
  {
    screen: { name: 'home' },
    name: 'Home',
    title: 'Fourfret: bass scale practice with a metronome',
    description: 'Free bass practice in your browser: scales and speed routines, a metronome, finding notes on the fretboard and ear training.',
  },
  {
    screen: { name: 'routine', routineId: 'warm-up' },
    name: 'Warm-up',
    title: 'Bass warm-up exercises with a metronome | Fourfret',
    description: 'Free bass warm-up exercises for both hands: finger drills, spider, zigzag and string crossing. They start slowly and speed up with a metronome.',
  },
  {
    screen: { name: 'routine', routineId: 'learn-a-scale' },
    name: 'Scales',
    title: 'Bass scales: practise any scale in any key | Fourfret',
    description: 'Practise bass scales in all 12 keys, with the notes on the fretboard, a tab and a metronome. Major, minor, pentatonic, blues and the modes. Free.',
  },
  {
    screen: { name: 'routine', routineId: 'speed' },
    name: 'Speed',
    title: 'Bass speed exercises that raise the tempo | Fourfret',
    description: 'Build plucking speed on bass with eighths, triplets, gallops and sixteenths. The metronome raises the tempo step by step. Free, in your browser.',
  },
  {
    screen: { name: 'metronome' },
    name: 'Metronome',
    title: 'Online metronome that speeds up by itself | Fourfret',
    description: 'A free online metronome that keeps a steady tempo or speeds up by itself, by as many BPM and after as many bars as you choose.',
  },
  {
    screen: { name: 'find' },
    name: 'Find the note',
    title: 'Learn the notes on the bass fretboard | Fourfret',
    description: 'A free game to learn the notes on a 4-string bass. Find every place a note is on the neck, with or without sharps and flats.',
  },
  {
    screen: { name: 'ear' },
    name: 'Guess the chords',
    title: 'Ear training for bass: guess the chords | Fourfret',
    description: 'Free ear training for bass players. Listen to a guitar loop, find the root notes on your own bass and work out the chords.',
  },
  ...SCALES.map(({ id, label }): Page => {
    const name = label[0].toUpperCase() + label.slice(1)
    return {
      screen: { name: 'scale', scale: id },
      name,
      title: `${name} scale on bass: notes, fretboard and tab | Fourfret`,
      description: `The ${label} scale on 4-string bass: ${formula(id).join(' ')}. See it on the fretboard and in tab, with its notes in all 12 keys, and play along with a metronome.`,
    }
  }),
]

export const pageFor = (screen: Screen): Page | undefined =>
  PAGES.find(p => JSON.stringify(p.screen) === JSON.stringify(screen))
