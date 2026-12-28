<script lang="ts">
  import { untrack } from 'svelte'
  import BpmInput from '../components/BpmInput.svelte'
  import ExerciseList from '../components/ExerciseList.svelte'
  import Logo from '../components/Logo.svelte'
  import NumberSelect from '../components/NumberSelect.svelte'
  import ScaleAbout from '../components/ScaleAbout.svelte'
  import ScaleSteps from '../components/ScaleSteps.svelte'
  import Volume from '../components/Volume.svelte'
  import { readyMade } from '../lib/builtins'
  import { EVERY_LOOPS, LOOPS, STEPS, targetsAbove } from '../lib/data'
  import { RHYTHMS, type Subdivision } from '../lib/music/exercises'
  import { noteNames, scaleById, SCALES, type ScaleId } from '../lib/music/scales'
  import { go, href, open } from '../lib/router.svelte'
  import { commonKey, commonRhythm, commonTempo, lengthText, loopsText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  /** A routine with its exercises. The address of a scale puts the whole routine in that scale. */
  let { routineId, scale }: { routineId: string; scale?: ScaleId } = $props()

  const routine = $derived(store.routine(routineId)!)
  const items = $derived(routine.items)
  const rhythms = $derived(readyMade(routineId)!.rhythms)
  /** Null when the exercises differ, or share one that isn't on offer. */
  const rhythm = $derived((rhythms || []).find(r => r === commonRhythm(items)) ?? null)
  const key = $derived(commonKey(items))
  const tempo = $derived(commonTempo(items))
  const seconds = $derived(items.map(store.seconds))
  /** Empty when there is nothing to play, or no end to it. */
  const length = $derived(items.length && !seconds.includes(null) ? lengthText(seconds) : '')
  const shown = $derived(!rhythms && key ? key.scale : null)
  const heading = $derived.by(() => {
    if (!scale || !shown) return routine.name
    const { label } = scaleById(shown)
    return `${label[0].toUpperCase()}${label.slice(1)} scale`
  })

  // Only when the address changes. Another tab can have its own scale open.
  $effect.pre(() => {
    if (scale) untrack(() => store.setKey(routineId, { scale }))
  })

  function pickScale(picked: ScaleId) {
    store.setKey(routineId, { scale: picked })
    if (routineId === 'learn-a-scale') go({ name: 'scale', scale: picked }, { replace: true })
  }
</script>

<main>
  <header class="bar">
    <Logo />
    <Volume />
  </header>

  <section>
    <h1>{heading}</h1>
    <div class="card">
      {#if tempo}
        <div class="common">
          {#if key}
            <label>
              Key
              <select
                aria-label="Key of the whole routine"
                value={key.root ?? ''}
                onchange={e => store.setKey(routine.id, { root: Number(e.currentTarget.value) })}
              >
                {#if key.root === null}<option value="" disabled>Mixed</option>{/if}
                {#each { length: 12 }, root (root)}
                  <option value={root}>{noteNames(root, key.scale ?? 'major')[0]}</option>
                {/each}
              </select>
            </label>
            <label>
              Scale
              <select
                aria-label="Scale of the whole routine"
                value={key.scale ?? ''}
                onchange={e => pickScale(e.currentTarget.value as ScaleId)}
              >
                {#if key.scale === null}<option value="" disabled>Mixed</option>{/if}
                {#each SCALES as { id, label } (id)}
                  <option value={id}>{label[0].toUpperCase() + label.slice(1)}</option>
                {/each}
              </select>
            </label>
          {/if}
          {#if rhythms}
            <label>
              Rhythm
              <select
                aria-label="Rhythm of the whole routine"
                value={rhythm ?? ''}
                onchange={e => store.setRhythm(routine.id, e.currentTarget.value as Subdivision)}
              >
                {#if rhythm === null}<option value="" disabled>Mixed</option>{/if}
                {#each rhythms as id (id)}<option value={id}>{RHYTHMS[id].label}</option>{/each}
              </select>
            </label>
          {/if}
          <label class="bpm">
            BPM
            <BpmInput label="Tempo of the whole routine, BPM" value={tempo.bpm} onchange={bpm => store.setTempo(routine.id, { bpm })} />
          </label>
          <label>
            Tempo
            <select
              aria-label="Tempo mode of the whole routine"
              value={tempo.speedUp === null ? '' : tempo.speedUp ? 'up' : 'keep'}
              onchange={e => store.setTempo(routine.id, { speedUp: e.currentTarget.value === 'up' })}
            >
              {#if tempo.speedUp === null}<option value="" disabled>Mixed</option>{/if}
              <option value="keep">Keep tempo</option>
              <option value="up">Speed up</option>
            </select>
          </label>
          {#if tempo.speedUp}
            <label>
              Speed up by
              <NumberSelect label="Speed up by" options={STEPS} value={tempo.step} text={n => `${n} BPM`} onchange={step => store.setTempo(routine.id, { step })} />
            </label>
            <label>
              Every
              <NumberSelect label="Every" options={EVERY_LOOPS} value={tempo.everyLoops} text={loopsText} onchange={everyLoops => store.setTempo(routine.id, { everyLoops })} />
            </label>
            <label>
              Target
              <NumberSelect
                label="Speed up to"
                options={targetsAbove(Math.max(...items.map(i => i.bpm)))}
                value={tempo.target}
                text={n => `To ${n} BPM`}
                onchange={target => store.setTempo(routine.id, { target })}
              />
            </label>
          {:else if tempo.speedUp === false}
            <label>
              Loops
              <NumberSelect label="How long" options={[...LOOPS, 0]} value={tempo.loops} text={loopsText} onchange={loops => store.setTempo(routine.id, { loops })} />
            </label>
          {/if}
        </div>
      {/if}
      {#if shown && key && key.root !== null}<ScaleSteps root={key.root} scale={shown} />{/if}
      {#if shown}<ScaleAbout scale={shown} />{/if}
      <div class="bar">
        <h2>Exercises</h2>
        <a href={href({ name: 'choose', routineId: routine.id })}>Choose exercises</a>
    </div>
    {#if routine.items.length}
      <ExerciseList {routine} />
    {:else}
      <p>Nothing here yet. Tap Choose exercises to add one.</p>
    {/if}
    </div>
  </section>

  <div class="dock play">
    <button class="primary big start" disabled={routine.items.length === 0} onclick={() => open(routine.id, 0)}>
      Play
      {#if length}<small>{length}</small>{/if}
    </button>
  </div>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    max-width: 640px;
    margin: 0 auto;
    padding: 12px 16px 0;
  }
  .common {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, auto));
    justify-content: start;
    gap: 14px;
    margin-bottom: 18px;
  }
  .common label {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
    color: var(--dim);
    font-size: var(--small);
  }
  .bpm {
    grid-column: 1;
  }
  .common label :global(:is(select, input)) {
    field-sizing: content;
    width: 100%;
    height: 40px;
    padding: 0;
    border-bottom: 1px solid var(--dim);
    border-radius: 0;
    background-color: transparent;
    font-size: 16px;
    font-weight: 600;
  }
  /* A thicker line instead of a frame. */
  .common label :global(:is(select, input):focus-visible) {
    border-color: var(--ink);
    box-shadow: 0 2px 0 var(--ink);
    outline: none;
  }
  .common label :global(select) {
    padding-right: 20px;
    background-position: right center;
  }
  .common label :global(input) {
    min-width: 40px;
    appearance: textfield;
  }
  h1 {
    overflow-wrap: anywhere;
  }
  section .bar > a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    text-underline-offset: 4px;
  }
  section > .card {
    margin-top: 14px;
    padding: 16px;
  }
  section {
    margin-top: 12px;
  }
  .play button {
    gap: 10px;
  }
  small {
    font-size: var(--small);
    font-weight: 500;
  }

  @media (min-width: 900px) {
    main {
      display: grid;
      grid-template: auto 1fr / minmax(0, 1fr);
      max-width: 960px;
      padding: 0 16px 40px;
    }
    header {
      --w: min(1168px, 100vw - 80px);
      width: var(--w);
      margin: 20px calc(50% - var(--w) / 2) 16px;
    }
    section {
      grid-area: 2 / 1;
      margin-top: 0;
    }
    h1 {
      padding-right: 210px;
      line-height: 56px;
    }
    section > .card {
      margin-top: 24px;
      padding: 24px 28px;
    }
    .common {
      grid-template-columns: repeat(5, auto);
      gap: 20px 40px;
      margin-bottom: 26px;
    }
    .common label :global(:is(select, input)) {
      font-size: var(--title);
    }
    /* Beside the name of the routine. */
    .play {
      z-index: 1;
      grid-area: 2 / 1;
      place-self: start end;
      position: static;
      margin: 0;
      padding: 0;
    }
    .play::before {
      display: none;
    }
    .play button {
      width: auto;
    }
  }
</style>
