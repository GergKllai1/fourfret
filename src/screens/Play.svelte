<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import ExerciseSettings from '../components/ExerciseSettings.svelte'
  import Fretboard from '../components/Fretboard.svelte'
  import ScaleInfo from '../components/ScaleInfo.svelte'
  import Tab from '../components/Tab.svelte'
  import TempoControls from '../components/TempoControls.svelte'
  import Volume from '../components/Volume.svelte'
  import { readyMade } from '../lib/builtins'
  import { clampBpm, type Item } from '../lib/data'
  import { exerciseTitle, type Exercise } from '../lib/music/exercises'
  import { player } from '../lib/player/player.svelte'
  import { go, href, takeStart } from '../lib/router.svelte'
  import { lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  let { routineId, item: index }: { routineId: string; item: number } = $props()

  const wide = new MediaQuery('min-width: 900px')
  let showTab = $state(true)
  let finished = $state(false)

  // Saving re-creates the screen object, so compare the place itself.
  const place = $derived(`${routineId}/${index}`)
  const routine = $derived(store.routine(routineId)!)
  const item = $derived(routine.items[index])
  const settings = $derived(store.data.settings)
  const loop = $derived(store.loop(item.exercise))
  const seconds = $derived(routine.items.map(store.seconds))
  const progress = $derived.by(() => {
    if (!player.playing) return seconds[index] ? `About ${lengthText([seconds[index]])}` : 'Until you stop'
    const { climb, loops } = item
    if (!climb) return loops ? `Loop ${player.loop} of ${Math.max(loops, player.loop)}` : `Loop ${player.loop}`
    if (player.held) return `Staying at ${player.bpm}`
    if (player.bpm >= climb.target) return `Last loops, ${player.loop} of ${climb.lastLoops}`
    const next = Math.min(climb.target, player.bpm + climb.step)
    return climb.everyLoops === 1 ? `Then ${next}` : `Loop ${player.loop} of ${climb.everyLoops}, then ${next}`
  })
  const note = $derived(player.playing ? loop.notes[player.index] : null)
  const current = $derived(note?.rest ? null : note)
  const hurts = $derived(readyMade(routineId)?.strenuous || loop.exercise.kind === 'chromatic' || loop.exercise.kind === 'spider')
  const key = $derived(loop.exercise.kind === 'scale' ? loop.exercise : null)

  $effect(() => {
    void place
    return () => {
      player.stop()
      finished = false
    }
  })

  onMount(() => {
    if (takeStart()) start()
  })

  const save = (change: Partial<Item>) => store.updateItem(routineId, { ...item, ...change })
  const at = (i: number) => ({ name: 'play' as const, routineId, item: i })

  function start() {
    finished = false
    void player.play(loop, { bpm: item.bpm, climb: item.climb, loops: item.loops, countIn: settings.countIn, onDone: next })
  }
  async function next() {
    if (index + 1 >= routine.items.length) {
      finished = true
      return
    }
    go(at(index + 1), { replace: true })
    await tick()
    start()
  }
  const toggle = () => (player.playing ? player.stop() : start())

  function setExercise(exercise: Exercise) {
    player.stop()
    save({ exercise })
    if (exercise.kind !== 'custom' && readyMade(routineId)?.rhythms) store.setRhythm(routineId, exercise.subdivision)
    if (exercise.kind !== 'scale' || loop.exercise.kind !== 'scale' || !store.isBuiltin(routineId)) return
    const { root, scale } = exercise
    store.setKey(routineId, { root, scale })
  }
  function setBpm(bpm: number) {
    save({ bpm })
    if (player.playing) player.setBpm(bpm)
  }
  function setClimb(climb: Item['climb']) {
    save({ climb })
    player.setClimb(climb)
    if (!climb) player.setHeld(false)
  }

  function setLoops(loops: Item['loops']) {
    save({ loops })
    player.setLoops(loops)
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if ((event.target as Element).closest?.('input, select, dialog, button, a, [role=button]')) return
    if (event.code === 'Space') {
      event.preventDefault()
      if (!event.repeat) toggle()
    } else if (event.key.toLowerCase() === 'h') {
      if (player.playing && item.climb) player.setHeld(!player.held)
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const bpm = player.playing ? player.bpm : item.bpm
      setBpm(clampBpm(bpm + (event.key === 'ArrowUp' ? 1 : -1)))
    }
  }
  // After a mouse click, Space should start and stop, not press the last button again.
  function releaseFocus() {
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
  }
</script>

<svelte:window {onkeydown} onpointerup={releaseFocus} />

<main class={{ wide: wide.current }}>
  <nav>
    <a class="button back" href={href({ name: 'routine', routineId })}>{routine.name}</a>
    <div>
      {#if !wide.current}
        <button onclick={() => (showTab = !showTab)}>{showTab ? 'Hide tab' : 'Show tab'}</button>
      {/if}
      <Volume />
    </div>
  </nav>

  {#if routine.items.length > 1}
    <ol>
      {#each routine.items as step, i (step.id)}
        <li style:flex-grow={seconds[i] ?? 180}>
          <a
            href={href(at(i))}
            aria-label="{i + 1} of {routine.items.length}: {exerciseTitle(store.loop(step.exercise).exercise).title}"
            aria-current={i === index ? 'step' : undefined}><span></span></a
          >
        </li>
      {/each}
    </ol>
  {/if}

  <header class="bar">
    <ExerciseSettings
      {routineId}
      exercise={loop.exercise}
      onchange={setExercise}
      adjustHref={href({ name: 'adjust', routineId, item: index })}
    />
    {#if loop.exercise.kind === 'scale'}
      <ScaleInfo root={loop.exercise.root} scale={loop.exercise.scale} />
    {/if}
  </header>

  <section class="view panel">
    <div class="neck"><Fretboard shape={loop.shape} {current} {key} maxFret={settings.maxFret} /></div>
    {#if wide.current || showTab}
      <div class="tab"><Tab
          notes={loop.notes}
          index={player.playing ? player.index : -1}
          compact={!wide.current}
        /></div>
    {/if}
  </section>

  <section class="controls panel">
    <TempoControls
      bpm={player.playing ? player.bpm : item.bpm}
      climb={item.climb}
      loops={item.loops}
      usual={store.usualClimb(routineId, item.id)}
      onbpm={setBpm}
      onclimb={setClimb}
      onloops={setLoops}
      tight
    />
    <div class="actions">
      <button
        class="toggle"
        aria-label="Count-in"
        aria-pressed={settings.countIn}
        disabled={player.playing}
        onclick={() => store.updateSettings({ countIn: !settings.countIn })}
      >
        <span>Count-in</span>
        <small>{settings.countIn ? 'On' : 'Off'}</small>
      </button>
      {#if item.climb}
        <button
          class="toggle"
          aria-pressed={player.held}
          disabled={!player.playing}
          onclick={() => player.setHeld(!player.held)}
        >
          {player.held ? 'Holding' : 'Hold'}
        </button>
      {/if}
      <button class="primary big" aria-label={player.playing ? 'Stop' : 'Play'} onclick={toggle}>
        <span>{player.countIn || (player.playing ? 'Stop' : 'Play')}</span>
        <small>{progress}</small>
      </button>
    </div>
    {#if wide.current}<p class="dim keys">Space: play or stop. H: hold. Up and down: tempo.</p>{/if}
    <p class="message" aria-live="polite">
      {#if player.failed}The sound couldn’t start. Tap Play again.{:else if finished}Routine done. Nice work.{:else if hurts && !player.playing}Stop if anything hurts, and rest.{/if}
    </p>
  </section>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    min-height: 560px;
  }
  nav {
    padding: 4px 16px 0;
  }
  nav div {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  header {
    padding: 0 16px 10px;
  }
  ol {
    display: flex;
    gap: 4px;
    margin: 0;
    padding: 0 16px;
    list-style: none;
  }
  li {
    flex: 1 1 0;
  }
  li a {
    display: block;
    padding: 17px 0;
  }
  li span {
    display: block;
    height: 10px;
    border-radius: 5px;
    background: var(--ink);
    opacity: 0.25;
  }
  [aria-current] span {
    background: var(--action);
    opacity: 1;
  }
  .view {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    background: var(--card);
  }
  .neck {
    flex: 1;
    min-height: 0;
  }
  .tab {
    padding: 8px 16px;
  }
  .controls {
    --control: var(--soft);
    display: grid;
    gap: 10px;
    padding: 12px 16px calc(14px + env(safe-area-inset-bottom));
    background: var(--card);
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .actions button {
    flex: 1;
    min-height: 58px;
    padding: 0 4px;
    border-radius: 29px;
    white-space: nowrap;
    flex-direction: column;
    font-weight: 700;
    line-height: 1.2;
  }
  .actions .toggle:first-child {
    flex: 1.25;
  }
  .actions .primary {
    flex: 2.4;
  }
  small {
    font-size: 14px;
    white-space: normal;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .toggle[aria-pressed='true'] {
    background: var(--ink);
    color: var(--card);
  }
  .message {
    text-align: center;
  }

  @media (max-width: 359px) {
    small {
      font-size: 12px;
    }
  }

  /* Leaves room for both the fretboard and the tab. */
  @media (max-width: 899px) and (max-height: 720px) {
    header {
      padding-bottom: 4px;
    }
    header :global(h1) {
      font-size: 22px;
    }
    header :global(.heading p:not(:has(a))) {
      display: none;
    }
    li a {
      padding: 8px 0;
    }
    .tab {
      padding: 4px 16px;
    }
    .controls {
      grid-template-columns: minmax(148px, 1fr) 1fr;
      grid-auto-flow: dense;
      gap: 6px 12px;
      padding: 8px 16px calc(8px + env(safe-area-inset-bottom));
    }
    .actions,
    .message {
      grid-column: 1 / -1;
    }
    .actions button {
      min-height: 52px;
    }
    .message {
      font-size: 14px;
    }
  }

  .wide nav,
  .wide ol,
  .wide header,
  .wide .controls,
  .wide .tab {
    padding-left: max(40px, 50vw - 590px);
    padding-right: max(40px, 50vw - 590px);
  }
  .wide .controls {
    grid-template-columns: 260px 1fr 1fr;
    align-items: start;
    column-gap: 40px;
  }
  .wide .keys {
    grid-column: 1 / -1;
  }
</style>
