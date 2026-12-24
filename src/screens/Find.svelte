<script module lang="ts">
  import type { QuizOptions } from '../lib/find/quiz.svelte'

  // Remembered until the app is closed.
  const options = $state<QuizOptions>({ frets: innerHeight < 640 ? 7 : 12, sharps: false })
</script>

<script lang="ts">
  import Fretboard from '../components/Fretboard.svelte'
  import Volume from '../components/Volume.svelte'
  import { noteLabel, Quiz } from '../lib/find/quiz.svelte'
  import { pitchClass } from '../lib/music/scales'
  import { player } from '../lib/player/player.svelte'
  import { href } from '../lib/router.svelte'

  const quiz = new Quiz(options)
  let message = $state('')

  $effect(() => {
    player.prepare()
    return () => player.stop()
  })

  function tap(string: number, fret: number) {
    const mark = quiz.tap(string, fret)
    if (!mark) return
    void player.pluck(string, fret)
    const wrong = Object.values(quiz.marks).filter(m => m === 'wrong').length
    if (quiz.finished) {
      message = wrong ? `All found, with ${wrong} wrong ${wrong === 1 ? 'tap' : 'taps'}.` : 'All found!'
    } else {
      message = mark === 'wrong' ? `That’s ${noteLabel(pitchClass(string, fret))}.` : ''
    }
  }

  function next() {
    quiz.next()
    message = ''
  }

  function showRest() {
    message = `You found ${quiz.found} of ${quiz.places.length}.`
    quiz.showRest()
  }
</script>

<main>
  <nav>
    <a class="button back" href={href({ name: 'home' })}>Home</a>
    <div class="options">
      <select aria-label="Frets" bind:value={options.frets} onchange={next}>
        <option value={7}>7 frets</option>
        <option value={12}>12 frets</option>
      </select>
      <button
        class="round small"
        aria-label="Include sharps and flats"
        aria-pressed={options.sharps}
        onclick={() => {
          options.sharps = !options.sharps
          next()
        }}
      >♯</button>
    </div>
    <Volume />
  </nav>
  <header class="bar" aria-live="polite" aria-atomic="true">
    <h1>Find every {noteLabel(quiz.note)}</h1>
    <span>{quiz.found} of {quiz.places.length}</span>
  </header>

  <div class="neck">
    <Fretboard
      shape={[]}
      key={null}
      maxFret={options.frets}
      upTo={options.frets}
      marks={quiz.marks}
      selectable={() => true}
      onselect={tap}
    />
  </div>

  <p class="message" aria-live="polite">{message}</p>
  <button class="primary big" onclick={quiz.finished ? next : showRest}>
    {quiz.finished ? 'Next note' : 'Show the rest'}
  </button>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 8px;
    height: 100dvh;
    min-height: 480px;
    max-width: 1100px;
    margin: 0 auto;
    padding: 4px 16px calc(12px + env(safe-area-inset-bottom));
  }
  .options {
    display: flex;
    gap: 8px;
    margin-left: auto;
  }
  [aria-pressed='true'] {
    background: var(--ink);
    color: var(--card);
  }
  header span {
    flex: none;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .neck {
    flex: 1;
    min-height: 0;
    margin: 0 -16px;
  }
  .message {
    min-height: 1.4em;
    text-align: center;
  }
  /* Takes its line even when empty, so the neck keeps its size. */
  .message:empty {
    display: block;
  }
  button.big {
    flex: none;
    width: 100%;
    max-width: 420px;
    align-self: center;
  }
  @media (max-width: 359px) {
    h1 {
      font-size: 22px;
    }
  }
  @media (min-width: 900px) {
    main {
      padding: 12px 40px 40px;
    }
    header {
      margin-top: auto;
    }
    .neck {
      max-height: 320px;
      margin: 0;
    }
    button.big {
      margin-bottom: auto;
    }
  }
</style>
