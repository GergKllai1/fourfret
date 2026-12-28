import { formula, SCALES } from './music/scales'
import type { Screen } from './router.svelte'

/** A screen that search engines can find, with what they show and the text below it. */
export interface Page {
  screen: Screen
  name: string
  title: string
  description: string
  about?: { heading: string; text: string[] }
}

export const PAGES: Page[] = [
  {
    screen: { name: 'home' },
    name: 'Home',
    title: 'Fourfret: bass scale practice with a metronome',
    description: 'Free bass practice in your browser: scales and speed routines, a metronome, finding notes on the fretboard and ear training.',
  },
  {
    screen: { name: 'practice' },
    name: 'Practice',
    title: 'Bass practice routines: warm-up, scales and speed | Fourfret',
    description: 'Free practice routines for 4-string bass. Warm up, learn scales and build speed, with the notes on the fretboard, a tab and a metronome.',
    about: {
      heading: 'Bass practice routines',
      text: [
        'Each routine is a short list of exercises for 4-string bass. You see the notes on the fretboard and in a tab, hear them played, and keep time with a metronome.',
        'Start with the warm-up, then pick scales or speed. You choose the exercises, their order and the tempo, and your choices stay on your device.',
      ],
    },
  },
  {
    screen: { name: 'routine', routineId: 'warm-up' },
    name: 'Warm-up',
    title: 'Bass warm-up exercises with a metronome | Fourfret',
    description: 'Free bass warm-up exercises for both hands: finger drills, spider, zigzag and string crossing. They start slowly and speed up with a metronome.',
    about: {
      heading: 'Bass warm-up exercises',
      text: [
        'This warm-up wakes up both hands: finger drills, zigzag and the spider for the fretting hand, open strings and string crossing for the plucking hand. Every exercise starts slowly and speeds up a little at a time.',
        'Most fretting drills start at the fifth fret, where the stretch is smaller. Five to ten minutes is plenty. Hold the tempo when it gets tense or uneven, and stop if anything hurts.',
      ],
    },
  },
  {
    screen: { name: 'routine', routineId: 'learn-a-scale' },
    name: 'Scales',
    title: 'Bass scales: practise any scale in any key | Fourfret',
    description: 'Practise bass scales in all 12 keys, with the notes on the fretboard, a tab and a metronome. Major, minor, pentatonic, blues and the modes. Free.',
    about: {
      heading: 'Bass scales in every key',
      text: [
        'Pick a key and a scale, and see its notes and steps before you play. There are ten scales: major, natural minor, the two pentatonics, blues, Dorian, Phrygian, Lydian, Mixolydian and Locrian.',
        'Start with one octave. When that gets easy, play every note within reach of one position, go up two octaves, or move through the whole neck.',
      ],
    },
  },
  {
    screen: { name: 'routine', routineId: 'speed' },
    name: 'Speed',
    title: 'Bass speed exercises that raise the tempo | Fourfret',
    description: 'Build plucking speed on bass with eighths, triplets, gallops and sixteenths. The metronome raises the tempo step by step. Free, in your browser.',
    about: {
      heading: 'Build speed on bass',
      text: [
        'Choose one plucking rhythm, eighths, triplets, gallop or sixteenths, and play it on open strings, across the strings and through a scale. The metronome raises the tempo step by step until your target.',
        'You decide how big the steps are and how many loops you play before each one. Stay loose: when it gets tense or uneven, hold the tempo or go back a little.',
      ],
    },
  },
  {
    screen: { name: 'metronome' },
    name: 'Metronome',
    title: 'Online metronome that speeds up by itself | Fourfret',
    description: 'A free online metronome that keeps a steady tempo or speeds up by itself, by as many BPM and after as many bars as you choose.',
    about: {
      heading: 'A metronome that can speed up',
      text: [
        'Keep a steady tempo, or let the metronome speed up while you play. Choose how many BPM to add, after how many bars, and where to stop.',
        'It clicks four beats to the bar, with an accent on the first.',
      ],
    },
  },
  {
    screen: { name: 'find' },
    name: 'Find the note',
    title: 'Learn the notes on the bass fretboard | Fourfret',
    description: 'A free game to learn the notes on a 4-string bass. Find every place a note is on the neck, with or without sharps and flats.',
    about: {
      heading: 'Learn the notes on the bass neck',
      text: [
        'You get a note, and tap every place it is on the neck, from the open strings to the eleventh fret. From the twelfth on, the notes repeat one octave higher.',
        'Start with the natural notes. The ♯ button adds sharps and flats.',
      ],
    },
  },
  {
    screen: { name: 'ear' },
    name: 'Guess the chords',
    title: 'Ear training for bass: guess the chords | Fourfret',
    description: 'Free ear training for bass players. Listen to a guitar loop, find the root notes on your own bass and work out the chords.',
    about: {
      heading: 'Ear training with your own bass',
      text: [
        'Listen to a guitar loop and find the root of each chord on your bass. Then listen for whether the chord is major or minor, and check your answer.',
        'On Easy you know the key and pick from a few chords. On Hard you also find the home chord yourself.',
      ],
    },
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
