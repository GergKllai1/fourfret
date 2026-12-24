<script module lang="ts">
  import { START_BPM, USUAL_CLIMB, type Climb } from '../lib/data'

  // The metronome stays at the last tempo until it's stopped.
  const USUAL: Climb = { ...USUAL_CLIMB, everyLoops: 4, lastLoops: Infinity }

  // Remembered until the app is closed.
  let bpm = $state(START_BPM)
  let climb = $state<Climb | null>(null)
</script>

<script lang="ts">
  import TempoControls from '../components/TempoControls.svelte'
  import Volume from '../components/Volume.svelte'
  import { clampBpm, MAX_BPM, MIN_BPM } from '../lib/data'
  import { player } from '../lib/player/player.svelte'
  import { href } from '../lib/router.svelte'

  const BEATS = 4

  const tempo = $derived(player.playing ? player.bpm : bpm)
  const beat = $derived(player.playing ? player.index : -1)
  const angle = $derived(beat < 0 ? 0 : beat % 2 ? 24 : -24)
  /** As on a real one, the higher the weight, the slower it swings. */
  const weight = $derived(62 + ((tempo - MIN_BPM) / (MAX_BPM - MIN_BPM)) * 76)
  const progress = $derived.by(() => {
    if (!player.playing || !climb) return ''
    if (tempo >= climb.target) return `Staying at ${tempo}`
    return `Bar ${player.loop} of ${climb.everyLoops}, then ${Math.min(climb.target, tempo + climb.step)}`
  })

  $effect(() => () => player.stop())

  const toggle = () =>
    player.playing
      ? player.stop()
      : void player.play({ beats: BEATS }, { bpm, climb, loops: null, countIn: false, onDone: () => {} })
  function setBpm(value: number) {
    bpm = value
    player.setBpm(value)
  }
  function setClimb(value: Climb | null) {
    if (!value) bpm = tempo
    climb = value
    player.setClimb(value)
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return
    if ((event.target as Element).closest?.('input, select, button, a')) return
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key]
    if (!step && event.code !== 'Space') return
    event.preventDefault()
    if (step) setBpm(clampBpm(tempo + step))
    else if (!event.repeat) toggle()
  }
  // After a mouse click, Space should start and stop, not press the last button again.
  function releaseFocus() {
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
  }
</script>

<svelte:window {onkeydown} onpointerup={releaseFocus} />

<main>
  <nav>
    <a class="button back" href={href({ name: 'home' })}>Home</a>
    <Volume />
  </nav>
  <h1>Metronome</h1>

  <svg class="metronome" viewBox="0 0 240 250" aria-hidden="true">
    <path class="body" d="M92 14h56a12 12 0 0 1 12 10l34 200a14 14 0 0 1-14 16H60a14 14 0 0 1-14-16L80 24a12 12 0 0 1 12-10Z" />
    <path class="face" d="M98 32h44l25 146H73Z" />
    {#each { length: 7 }, i (i)}<path class="mark" d="M112 {50 + i * 17}h16" />{/each}
    <g class="arm" style:rotate="{angle}deg" style:transition-duration="{60 / tempo}s">
      <path d="M120 196V22" />
      <rect x="106" y={weight - 11} width="28" height="22" rx="5" />
    </g>
    <path class="base" d="M70 196h100l5 28H65Z" />
    <circle class="pivot" cx="120" cy="196" r="7" />
  </svg>

  <div class="beats" aria-hidden="true">
    {#each { length: BEATS }, i (i)}<span class={{ first: i === 0, on: i === beat }}></span>{/each}
  </div>

  <section class="card">
    <TempoControls bpm={tempo} {climb} usual={USUAL} onbpm={setBpm} onclimb={setClimb} />
    <p class="dim">{progress}</p>
  </section>

  <div class="dock">
    {#if player.failed}<p role="alert">The sound couldn’t start. Tap Play again.</p>{/if}
    <button class="primary big" onclick={toggle}>{player.playing ? 'Stop' : 'Play'}</button>
  </div>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-width: 480px;
    margin: 0 auto;
    padding: 4px 16px 0;
  }
  .metronome {
    flex: 1 1 150px;
    width: 100%;
    min-height: 130px;
    max-height: 320px;
    overflow: visible;
  }
  .body {
    fill: var(--card);
  }
  .face {
    fill: var(--board);
  }
  .mark {
    stroke: var(--fret);
    stroke-width: 2;
  }
  .base {
    fill: var(--soft);
  }
  .arm {
    transform-origin: 120px 196px;
    transition: rotate linear;
    transition-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  }
  .arm path {
    stroke: var(--string);
    stroke-width: 5;
    stroke-linecap: round;
  }
  .arm rect {
    fill: var(--action);
  }
  .pivot {
    fill: var(--accent);
  }
  .beats {
    display: flex;
    justify-content: center;
    gap: 16px;
  }
  .beats span {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--on-body);
    opacity: 0.3;
  }
  .beats .on {
    background: var(--action);
    opacity: 1;
  }
  .beats .first.on {
    background: var(--on-body);
    scale: 1.3;
  }
  section {
    display: grid;
    gap: 12px;
    padding: 16px;
  }
  section p {
    min-height: 1.4em;
    text-align: center;
  }
  .dock p {
    margin-bottom: 8px;
    text-align: center;
  }
  @media (max-height: 640px) {
    main {
      gap: 8px;
    }
    h1 {
      position: absolute;
      clip-path: inset(50%);
    }
    .metronome {
      flex-basis: 100px;
      min-height: 100px;
    }
    section {
      padding: 10px 16px 6px;
      gap: 8px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .arm {
      rotate: none !important;
    }
  }
</style>
