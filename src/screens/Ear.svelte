<script module lang="ts">
  import type { Style } from '../lib/ear/loops'
  import type { Level } from '../lib/ear/round.svelte'

  // Remembered until the app is closed.
  let style = $state<Style | 'mix'>('mix')
  let level = $state<Level>('easy')
  let bpm = $state(70)
</script>

<script lang="ts">
  import { tick } from 'svelte'
  import BpmInput from '../components/BpmInput.svelte'
  import Logo from '../components/Logo.svelte'
  import Volume from '../components/Volume.svelte'
  import { chordName, keyText, STYLES, typesFor, type ChordType } from '../lib/ear/loops'
  import { LOOPS_PER_ROUND, Round, type Slot } from '../lib/ear/round.svelte'
  import { player } from '../lib/player/player.svelte'

  const TYPE_LABELS: Record<ChordType, string> = { major: 'Major', minor: 'Minor', seventh: '7', power: '' }
  const MARKS = { open: '', right: '✓', wrong: '✗', shown: 'answer' }

  let round = $state.raw(new Round(style, level))
  let type = $state<ChordType>('major')
  let result = $state('')

  const question = $derived(round.question)
  const types = $derived(typesFor(question.style))
  const pickedType = $derived(types.includes(type) ? type : types[0])
  const rootsOnly = $derived(types[0] === 'power')
  const homeLabel = $derived(rootsOnly ? 'Home note' : 'Home chord')
  const choices = $derived(
    level === 'easy' ? question.choices : Array.from({ length: 12 }, (_, root) => ({ root, type: pickedType })),
  )
  const twoHomes = $derived(
    round.solved && question.homes.length > 1
      ? ` Both ${question.homes.map(home => chordName(home, question)).join(' and ')} can feel like home here.`
      : '',
  )
  /** On Hard the home chord comes before the loop. */
  const first = $derived(level === 'hard' ? 1 : 0)
  const heard = $derived(player.playing ? player.index + first : -1)

  $effect(() => () => player.stop())

  const start = () =>
    void player.play(
      { chords: question.chords },
      { bpm, climb: null, loops: null, countIn: false, onDone: () => {} },
    )
  const toggle = () => (player.playing ? player.stop() : start())

  /** Changes the loop, and plays the new one if the old one was playing. */
  function change(update: () => void) {
    const wasPlaying = player.playing
    player.stop()
    update()
    result = ''
    if (wasPlaying && !round.finished) start()
  }
  const useOptions = () => change(() => (round = new Round(style, level)))
  const newChallenge = () => change(() => round.restart())

  /** Pressing a button can remove it. Someone on a keyboard then goes on from the next one. */
  async function keepPlace(press: () => void) {
    const hadFocus = document.activeElement !== document.body
    press()
    await tick()
    if (!hadFocus || document.activeElement !== document.body) return
    const next = document.querySelector<HTMLElement>('main .next') ?? document.querySelector<HTMLElement>('main .slot')
    next?.focus()
  }

  function check() {
    round.check()
    const right = round.slots.filter(s => s.state === 'right').length
    result = round.solved ? 'All right!' : `${right} of ${round.slots.length} right. Change the others and check again.`
  }
  function showAnswer() {
    round.showAnswer()
    result = 'Play along and listen for them.'
  }
  function setBpm(value: number) {
    bpm = value
    player.setBpm(value)
  }

  const isDone = (slot: Slot) => slot.state === 'right' || slot.state === 'shown'
  const nameOf = (slot: Slot) =>
    slot.answer ? chordName(slot.answer, level === 'easy' || isDone(slot) ? question : undefined) : '?'
  function describe(slot: Slot, i: number) {
    const place = i < first ? homeLabel : `Chord ${i + 1 - first}`
    const state = { open: '', right: ', right', wrong: ', wrong', shown: ', the answer' }[slot.state]
    return `${place}: ${slot.answer ? nameOf(slot) : 'empty'}${state}`
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.code !== 'Space' || event.ctrlKey || event.metaKey || event.altKey || round.finished) return
    if ((event.target as Element).closest?.('input, select, button, a')) return
    event.preventDefault()
    if (!event.repeat) toggle()
  }
  // After a mouse click, Space should start and stop, not press the last button again.
  function releaseFocus() {
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
  }
</script>

<svelte:window {onkeydown} onpointerup={releaseFocus} />

{#snippet box(slot: Slot, i: number)}
  <button
    class={['slot', slot.state]}
    aria-label={describe(slot, i)}
    aria-pressed={!round.solved && round.selected === i}
    aria-current={heard === i ? 'true' : undefined}
    onclick={() => !isDone(slot) && round.select(i)}
  >
    <strong>{nameOf(slot)}</strong>
    {#if MARKS[slot.state]}<small>{MARKS[slot.state]}</small>{/if}
  </button>
{/snippet}

<main>
  <nav>
    <Logo />
    {#if !round.finished}<button class="new" onclick={newChallenge}>New challenge</button>{/if}
    <Volume />
  </nav>
  <header class="bar">
    <h1>Guess the chords</h1>
    {#if !round.finished}<span>{round.number} of {LOOPS_PER_ROUND}</span>{/if}
  </header>

  <div class="card options">
    <label>
      Style
      <select bind:value={style} onchange={useOptions}>
        {#each Object.entries(STYLES) as [id, label] (id)}<option value={id}>{label}</option>{/each}
      </select>
    </label>
    <label>
      Level
      <select bind:value={level} onchange={useOptions}>
        <option value="easy">Easy</option>
        <option value="hard">Hard</option>
      </select>
    </label>
    <div class="tempo">
      <span aria-hidden="true">BPM</span>
      <BpmInput label="Tempo" value={bpm} onchange={setBpm} />
    </div>
    {#if !round.finished}
      <p class="dim">
        {rootsOnly
          ? 'Find each root on your bass. Power chords are neither major nor minor.'
          : `Find each root on your bass, then listen for ${types.length > 2 ? 'major, minor or 7' : 'major or minor'}.`}
      </p>
    {/if}
  </div>

  {#if round.finished}
    <section class="card end">
      <h2 id="score">{round.firstTry} of {LOOPS_PER_ROUND} right on the first check.</h2>
      <button class="strong big next" aria-describedby="score" onclick={() => keepPlace(newChallenge)}>New challenge</button>
    </section>
  {:else}
    <section class="card">
      {#if level === 'hard'}
        <div class="home">
          <span>{homeLabel}</span>
          {@render box(round.slots[0], 0)}
        </div>
      {/if}
      {#if level === 'easy' || (round.solved && !rootsOnly)}<h2>{keyText(question)}</h2>{/if}
      <div class="loop">
        {#each round.slots.slice(first) as slot, i (i)}{@render box(slot, i + first)}{/each}
      </div>
      <p aria-live="polite">{result}{twoHomes}</p>

      {#if round.solved}
        <button class="dark next" onclick={() => keepPlace(() => change(() => round.next()))}>
          {round.number === LOOPS_PER_ROUND ? 'See the result' : 'Next loop'}
        </button>
      {:else}
        {#if level === 'hard' && types.length > 1}
          <div class="types" role="group" aria-label="Kind of chord">
            {#each types as id (id)}
              <button aria-pressed={id === pickedType} onclick={() => (type = id)}>{TYPE_LABELS[id]}</button>
            {/each}
          </div>
        {/if}
        <div class={['choices', level]} role="group" aria-label={rootsOnly ? 'Pick a root note' : 'Pick a chord'}>
          {#each choices as chord (chord.root + chord.type)}
            <button onclick={() => round.pick({ ...chord })}>{chordName(chord, level === 'easy' ? question : undefined)}</button>
          {/each}
        </div>
        <div class="pair">
          <button onclick={() => keepPlace(showAnswer)}>Show answer</button>
          <button class="dark" disabled={!round.full} onclick={() => keepPlace(check)}>Check</button>
        </div>
      {/if}
    </section>

    <div class="dock">
      {#if player.failed}<p role="alert">The sound couldn’t start. Tap Play again.</p>{/if}
      <button class="primary big" onclick={toggle}>{player.playing ? 'Stop' : 'Play'}</button>
    </div>
  {/if}
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-width: 600px;
    margin: 0 auto;
    padding: 12px 16px 0;
  }
  .new {
    margin-left: auto;
  }
  header span {
    flex: none;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .options {
    display: grid;
    grid-template-columns: 1fr 1fr 76px;
    gap: 8px 12px;
    padding: 10px 16px 12px;
  }
  .options label,
  .tempo {
    display: grid;
    gap: 4px;
    font-size: var(--small);
  }
  .options p {
    grid-column: 1 / -1;
    font-size: var(--small);
    line-height: 1.3;
  }
  select {
    min-width: 0;
    font-size: 16px;
  }
  section {
    display: grid;
    gap: 14px;
    padding: 16px;
  }
  .end {
    padding: 28px 16px;
    text-align: center;
  }
  .home {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    gap: 8px;
    font-weight: 600;
  }
  .loop {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 3px;
    overflow: hidden;
    border: 3px solid var(--ink);
    border-radius: var(--corner);
    background: var(--ink);
  }
  .slot {
    flex-direction: column;
    min-width: 0;
    min-height: 84px;
    padding: 4px;
    border-radius: 0;
    background: var(--card);
    line-height: 1.15;
  }
  .home .slot {
    border: 3px solid var(--ink);
    border-radius: var(--corner);
  }
  .slot strong {
    font-size: var(--large);
  }
  .slot small {
    font-size: var(--small);
    font-weight: 600;
  }
  .slot[aria-pressed='true'] {
    box-shadow: inset 0 0 0 5px var(--accent);
  }
  .slot.wrong {
    color: var(--wrong);
  }
  .slot.right,
  .slot.shown {
    cursor: default;
  }
  .slot.right {
    background: var(--right);
  }
  .slot[aria-current] {
    background: var(--accent);
    color: var(--on-accent);
  }
  .slot[aria-current][aria-pressed='true'] {
    box-shadow: inset 0 0 0 5px var(--ink);
  }
  .slot:focus-visible {
    outline-offset: -11px;
  }
  .slot[aria-current]:focus-visible {
    outline-color: var(--on-accent);
  }
  @media (max-width: 359px) {
    .new {
      padding: 0 8px;
      font-size: var(--small);
    }
  }
  @media (max-width: 399px) {
    .slot strong {
      font-size: var(--title);
    }
  }
  .types {
    display: flex;
    gap: 8px;
  }
  .types button {
    flex: 1;
    padding: 0;
  }
  .types [aria-pressed='true'],
  .dark {
    background: var(--ink);
    color: var(--card);
  }
  .dark {
    min-height: 52px;
    font-weight: 600;
  }
  @media (max-width: 899px) {
    .dark {
      min-height: 46px;
    }
  }
  .choices {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .choices.hard {
    grid-template-columns: repeat(4, 1fr);
  }
  @media (min-width: 600px) {
    .choices.hard {
      grid-template-columns: repeat(6, 1fr);
    }
  }
  .choices button {
    padding: 0;
    font-weight: 600;
  }
  .pair {
    max-width: none;
  }
  .pair button {
    padding: 0 8px;
  }
  @media (min-width: 900px) {
    main {
      display: grid;
      grid-template: auto auto auto 1fr / minmax(0, 5fr) minmax(0, 7fr);
      gap: 22px 64px;
      max-width: 1200px;
      padding: 0 16px 40px;
    }
    nav {
      grid-column: 1 / -1;
    }
    header,
    .options,
    .dock {
      grid-column: 1;
    }
    .options {
      gap: 20px 12px;
      padding: 26px;
    }
    .options p {
      font-size: inherit;
    }
    section {
      grid-area: 2 / 2 / span 3;
      align-self: start;
      gap: 20px;
      padding: 26px;
    }
    .slot {
      min-height: 120px;
    }
    .slot strong {
      font-size: var(--huge);
    }
    .dock {
      position: static;
      align-self: start;
      margin: 0;
      padding: 0;
    }
    .dock::before {
      display: none;
    }
  }
  .dock p {
    margin-bottom: 8px;
    text-align: center;
  }
</style>
