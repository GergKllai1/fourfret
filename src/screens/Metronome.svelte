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
  import { clampBpm, climbFrom, MAX_BPM, MIN_BPM } from '../lib/data'
  import { player } from '../lib/player/player.svelte'
  import { href } from '../lib/router.svelte'

  const BEATS = 4
  const SCALE = [40, 80, 120, 160, 200]

  const tempo = $derived(player.playing ? player.bpm : bpm)
  const beat = $derived(player.playing ? player.index : -1)
  const angle = $derived(beat < 0 ? 0 : beat % 2 ? 24 : -24)
  /** Where a tempo is on the scale. As on a real one, the higher the weight, the slower it swings. */
  const height = (value: number) => 48 + ((value - MIN_BPM) / (MAX_BPM - MIN_BPM)) * 116
  const weight = $derived(height(tempo))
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
    climb &&= climbFrom(bpm, climb)
    player.setBpm(value)
    player.setClimb(climb)
  }
  function setClimb(value: Climb | null) {
    if (!value) bpm = tempo
    climb = value && climbFrom(tempo, value)
    player.setClimb(climb)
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
    <path class="body" d="M72 8h96l36 234H36Z" />
    <path class="face" d="M84 22h72l24 160H60Z" />
    {#each SCALE as value (value)}
      <path class="mark" d="M110 {height(value)}h20" />
      <text class="value" x="98" y={height(value)}>{value}</text>
    {/each}
    <g class="arm" style:rotate="{angle}deg" style:transition-duration="{60 / tempo}s">
      <path d="M120 196V22" />
      <rect x="106" y={weight - 11} width="28" height="22" rx="1" />
    </g>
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
  .value {
    fill: var(--string);
    font-size: 11px;
    text-anchor: end;
  }
  .arm {
    transform-origin: 120px 196px;
    transition: rotate linear;
    transition-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  }
  .arm path {
    stroke: var(--on-body);
    stroke-width: 5;
    stroke-linecap: round;
  }
  .arm rect {
    fill: var(--accent);
  }
  .pivot {
    fill: var(--board);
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
    background: var(--on-body);
    opacity: 1;
  }
  .beats .first.on {
    background: var(--accent);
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
  @media (min-width: 900px) {
    main {
      display: grid;
      grid-template: auto auto auto auto 1fr / 1fr 1fr;
      gap: 20px 80px;
      max-width: 1000px;
      padding: 0 16px 40px;
    }
    nav {
      grid-column: 1 / -1;
    }
    .metronome {
      grid-area: 2 / 1 / span 4;
      height: 560px;
      max-height: calc(100dvh - 150px);
    }
    h1,
    .beats,
    section,
    .dock {
      grid-column: 2;
    }
    h1 {
      margin-top: 40px;
    }
    .beats {
      justify-content: start;
    }
    section {
      padding: 24px;
    }
    .dock {
      position: static;
      margin: 0;
      padding: 0;
    }
    .dock::before {
      display: none;
    }
  }
  @media (max-height: 640px) {
    main {
      row-gap: 8px;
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
