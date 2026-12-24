<script lang="ts">
  import BpmInput from '../components/BpmInput.svelte'
  import ClimbPlan from '../components/ClimbPlan.svelte'
  import ExerciseSummary from '../components/ExerciseSummary.svelte'
  import Volume from '../components/Volume.svelte'
  import { readyMade } from '../lib/builtins'
  import { RHYTHMS, type Subdivision } from '../lib/music/exercises'
  import { noteNames, SCALES, type ScaleId } from '../lib/music/scales'
  import { go, href, open } from '../lib/router.svelte'
  import { commonClimb, commonKey, commonRhythm, commonTempo, lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  /** The list of routines, with one of them open. */
  let { routineId }: { routineId?: string } = $props()

  const routine = $derived(routineId ? store.routine(routineId) : undefined)
  const items = $derived(routine?.items ?? [])
  const rhythms = $derived(routineId && readyMade(routineId)?.rhythms)
  /** Null when the exercises differ, or share one that isn't on offer. */
  const rhythm = $derived((rhythms || []).find(r => r === commonRhythm(items)) ?? null)
  const key = $derived(commonKey(items))
  const tempo = $derived(commonTempo(items))
  const climb = $derived(commonClimb(items))

  $effect(() => {
    void routineId
    scrollTo(0, 0)
  })

  const edit = (id: string) => go({ name: 'edit', routineId: id })
  function create() {
    const id = crypto.randomUUID()
    store.saveRoutine({ id, name: 'My routine', updatedAt: '', items: [] })
    edit(id)
  }
</script>

<main class={{ open: routine }}>
  <header class="bar">
    {#if routine}
      <a class="button back phone" href={href({ name: 'practice' })}>Practice</a>
    {/if}
    <a class={['button back', routine && 'wide']} href={href({ name: 'home' })}>Home</a>
    <Volume />
  </header>

  <nav class="picker" aria-label="Routines">
    <svelte:element this={routine ? 'h2' : 'h1'}>Practice</svelte:element>
    {#each store.routines as r (r.id)}
      {const length = $derived(r.items.length ? lengthText(r.items.map(store.seconds)) : 'Empty')}
      <a class="button tile" aria-current={r.id === routineId ? 'page' : undefined} href={href({ name: 'routine', routineId: r.id })}>
        <strong>{r.name}</strong>
        {#if readyMade(r.id)}<span>{readyMade(r.id)!.about}</span>{/if}
        <span>{length}</span>
      </a>
    {/each}
    <button class="tile new bare" onclick={create}>New routine</button>
  </nav>

  {#if routine}
    <section class="routine">
      <div class="bar">
        <h1>{routine.name}</h1>
        {#if store.isBuiltin(routine.id)}
          <a class="button" href={href({ name: 'choose', routineId: routine.id })}>Choose exercises</a>
        {:else}
          <button onclick={() => edit(routine.id)}>Edit</button>
        {/if}
      </div>
      {#if tempo}
        <div class="common">
          {#if key}
            <span>Key</span>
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
            {#if !readyMade(routine.id)?.fixedScale}
              <select
                aria-label="Scale of the whole routine"
                value={key.scale ?? ''}
                onchange={e => store.setKey(routine.id, { scale: e.currentTarget.value as ScaleId })}
              >
                {#if key.scale === null}<option value="" disabled>Mixed</option>{/if}
                {#each SCALES as { id, label } (id)}
                  <option value={id}>{label[0].toUpperCase() + label.slice(1)}</option>
                {/each}
              </select>
            {/if}
          {/if}
          {#if rhythms}
            <span>Rhythm</span>
            <select
              class="rhythm"
              aria-label="Rhythm of the whole routine"
              value={rhythm ?? ''}
              onchange={e => store.setRhythm(routine.id, e.currentTarget.value as Subdivision)}
            >
              {#if rhythm === null}<option value="" disabled>Mixed</option>{/if}
              {#each rhythms as id (id)}<option value={id}>{RHYTHMS[id].label}</option>{/each}
            </select>
          {/if}
          <span>Tempo</span>
          <BpmInput label="Tempo of the whole routine" value={tempo.bpm} onchange={bpm => store.setTempo(routine.id, { bpm })} />
          <select
            aria-label="Tempo mode of the whole routine"
            value={tempo.speedUp === null ? '' : tempo.speedUp ? 'up' : 'keep'}
            onchange={e => store.setTempo(routine.id, { speedUp: e.currentTarget.value === 'up' })}
          >
            {#if tempo.speedUp === null}<option value="" disabled>Mixed</option>{/if}
            <option value="keep">Keep tempo</option>
            <option value="up">Speed up</option>
          </select>
          {#if climb}
            <div class="climb"><ClimbPlan {climb} onchange={change => store.setClimb(routine.id, change)} /></div>
          {/if}
        </div>
      {/if}
      {#if routine.items.length}
        <ol>
          {#each routine.items as item, i (item.id)}
            <li>
              <a class="card" href={href({ name: 'play', routineId: routine.id, item: i })}><ExerciseSummary {item} /></a>
            </li>
          {/each}
        </ol>
      {:else}
        <p>Nothing here yet. Tap {store.isBuiltin(routine.id) ? 'Choose exercises' : 'Edit'} to add one.</p>
      {/if}
      {#if store.isBuiltin(routine.id)}
        <p class="copy">
          Want to change more?
          <button class="link" onclick={() => edit(store.copyRoutine(routine.id).id)}>Edit a copy</button>
        </p>
      {/if}
    </section>

    <div class="dock play">
      <button class="primary big" disabled={routine.items.length === 0} onclick={() => open(routine.id, 0)}>
        Play {routine.name}
      </button>
    </div>
  {/if}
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
    grid-template-columns: auto 90px minmax(0, 260px);
    justify-content: start;
    align-items: center;
    gap: 8px 10px;
    margin: 10px 0 12px;
    font-weight: 600;
  }
  .rhythm,
  .climb {
    grid-column: 2 / -1;
  }
  .common > span {
    grid-column: 1;
  }
  .common select {
    min-width: 0;
  }
  h1 {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .picker {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
    margin: 12px 0 20px;
  }
  .tile {
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
    min-width: 0;
    min-height: 74px;
    padding: 12px 20px;
    text-align: left;
    font-weight: 400;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .tile strong {
    font-size: 18px;
  }
  .tile span {
    font-size: 15px;
  }
  @media (max-width: 899px) {
    .tile {
      min-height: 60px;
      padding: 9px 16px;
    }
    .tile strong {
      font-size: 17px;
    }
    .tile span {
      font-size: 14px;
    }
  }
  .tile[aria-current] {
    background: var(--action);
    color: var(--on-action);
  }
  .routine {
    margin-top: 12px;
  }
  .new {
    align-items: center;
    min-height: 48px;
    box-shadow: inset 0 0 0 2px var(--ink);
    font-weight: 600;
  }
  ol {
    display: grid;
    gap: 8px;
    margin: 6px 0 0;
    padding: 0;
    list-style: none;
  }
  li a {
    display: block;
    padding: 10px;
    text-decoration: none;
  }
  .copy {
    margin-top: 6px;
    color: var(--dim);
  }
  .play button {
    overflow-wrap: anywhere;
  }

  @media (max-width: 379px) {
    .common {
      grid-template-columns: auto 82px minmax(0, 260px);
    }
  }
  @media (max-width: 899px) {
    .wide,
    main.open .picker {
      display: none;
    }
  }
  @media (min-width: 900px) {
    .phone {
      display: none;
    }
    header {
      margin-bottom: 16px;
    }
    .picker {
      align-content: start;
      margin: 0;
    }
    main.open {
      display: grid;
      grid-template: auto auto 1fr / 280px 1fr;
      column-gap: 40px;
      max-width: 1100px;
      padding: 24px 40px 40px;
    }
    .open header {
      grid-column: 1 / -1;
    }
    .open .picker {
      grid-area: 2 / 1 / 4;
    }
    .routine {
      grid-area: 3 / 2;
      margin-top: 0;
    }
    .play {
      grid-area: 2 / 2;
      margin: 0;
      padding: 0 0 20px;
      z-index: 1;
    }
    .play::before {
      display: none;
    }
  }
</style>
