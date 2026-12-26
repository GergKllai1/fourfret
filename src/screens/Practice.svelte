<script lang="ts">
  import BpmInput from '../components/BpmInput.svelte'
  import ClimbPlan from '../components/ClimbPlan.svelte'
  import ExerciseSummary from '../components/ExerciseSummary.svelte'
  import ScaleSteps from '../components/ScaleSteps.svelte'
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
  const seconds = $derived(items.map(store.seconds))
  /** Empty when there is nothing to play, or no end to it. */
  const length = $derived(items.length && !seconds.includes(null) ? lengthText(seconds) : '')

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
    <div class={['list', { card: !routine }]}>
      {#each store.routines as r (r.id)}
        {const length = $derived(r.items.length ? lengthText(r.items.map(store.seconds)) : 'Empty')}
        <a class="row" aria-current={r.id === routineId ? 'page' : undefined} href={href({ name: 'routine', routineId: r.id })}>
          <strong>{r.name}</strong>
          <span>{length}</span>
          {#if readyMade(r.id)}<span class="dim about">{readyMade(r.id)!.about}</span>{/if}
        </a>
      {/each}
      <button class="new bare" onclick={create}>New routine</button>
    </div>
  </nav>

  {#if routine}
    <section class="routine">
      <h1>{routine.name}</h1>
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
                  onchange={e => store.setKey(routine.id, { scale: e.currentTarget.value as ScaleId })}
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
            <label>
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
            {#if climb}
              <div class="climb"><ClimbPlan bpm={Math.max(...items.map(i => i.bpm))} {climb} onchange={change => store.setClimb(routine.id, change)} /></div>
            {/if}
          </div>
        {/if}
        {#if !rhythms && key && key.root !== null && key.scale !== null}<ScaleSteps root={key.root} scale={key.scale} />{/if}
        <div class="bar">
          <h2>Exercises</h2>
          {#if store.isBuiltin(routine.id)}
            <a href={href({ name: 'choose', routineId: routine.id })}>Choose exercises</a>
          {:else}
            <button class="link" onclick={() => edit(routine.id)}>Edit</button>
          {/if}
      </div>
      {#if routine.items.length}
        <ol>
          {#each routine.items as item, i (item.id)}
            <li>
              <a href={href({ name: 'play', routineId: routine.id, item: i })}><ExerciseSummary {item} lengthAside /></a>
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
      </div>
    </section>

    <div class="dock play">
      <button class="primary big start" disabled={routine.items.length === 0} onclick={() => open(routine.id, 0)}>
        Play
        {#if length}<small>{length}</small>{/if}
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
    display: flex;
    flex-wrap: wrap;
    gap: 16px 26px;
    margin-bottom: 18px;
  }
  .common label {
    display: grid;
    min-width: 0;
    color: var(--dim);
    font-size: 16px;
  }
  .common label :global(:is(select, input)) {
    field-sizing: content;
    max-width: 100%;
    height: 44px;
    padding: 0;
    border-bottom: 2px solid var(--dim);
    border-radius: 0;
    background-color: transparent;
    font-size: 26px;
    font-weight: 600;
  }
  .common label :global(select) {
    padding-right: 26px;
    background-position: right 4px center;
  }
  .common label :global(input) {
    width: 80px;
    appearance: textfield;
  }
  .climb {
    flex: 1 1 260px;
    align-self: end;
    max-width: 420px;
  }
  h1 {
    overflow-wrap: anywhere;
  }
  h2 {
    font-size: 21px;
    font-weight: 600;
  }
  .routine .bar > a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    text-underline-offset: 4px;
  }
  .picker {
    display: block;
    margin: 12px 0 20px;
  }
  .list.card {
    padding: 4px 16px;
  }
  .card > .row:first-child {
    border-top: 0;
  }
  .routine > .card {
    margin-top: 14px;
    padding: 16px;
  }
  .picker h1,
  .picker h2 {
    margin-bottom: 12px;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 0 14px;
    padding: 13px 0;
    border-top: 1px solid var(--hair);
    line-height: 1.35;
    text-decoration: none;
    font-variant-numeric: tabular-nums;
  }
  .row strong {
    font-size: 21px;
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  .about {
    grid-column: 1 / -1;
    font-size: 16px;
  }
  .row[aria-current] strong {
    font-weight: 700;
  }
  .row[aria-current] strong::before {
    content: '';
    display: inline-block;
    width: 12px;
    height: 12px;
    margin-right: 9px;
    border-radius: 50%;
    background: #e04a2a;
  }
  .row:hover strong,
  li a:hover :global(strong) {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .new {
    justify-content: flex-start;
    width: 100%;
    min-height: 50px;
    padding: 0;
    border-top: 1px solid var(--hair);
    border-radius: 0;
  }
  .new:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .routine {
    margin-top: 12px;
  }
  ol {
    margin: 0;
    padding: 0;
    border-bottom: 1px solid var(--hair);
    list-style: none;
  }
  li a {
    display: block;
    padding: 14px 0;
    border-top: 1px solid var(--hair);
    text-decoration: none;
  }
  .copy {
    margin-top: 6px;
    color: var(--dim);
  }
  .play button {
    gap: 10px;
  }
  small {
    font-size: 16px;
    font-weight: 500;
  }

  @media (max-width: 899px) {
    .wide,
    main.open .picker {
      display: none;
    }
    .common {
      gap: 14px 18px;
    }
    .common label :global(:is(select, input)) {
      height: 40px;
      font-size: 22px;
    }
    .common label :global(select) {
      padding-right: 22px;
    }
    .common label :global(input) {
      width: 62px;
    }
  }
  @media (min-width: 900px) {
    .phone {
      display: none;
    }
    header {
      margin-bottom: 16px;
    }
    main {
      max-width: 1248px;
      padding: 20px 40px 40px;
    }
    .picker {
      width: min(640px, 100%);
      margin: 0 auto;
    }
    main.open {
      display: grid;
      grid-template: auto 1fr / 270px minmax(0, 1fr);
      column-gap: 72px;
    }
    .open header {
      grid-column: 1 / -1;
    }
    .open .picker {
      grid-area: 2 / 1;
    }
    .routine {
      grid-area: 2 / 2;
      margin-top: 0;
    }
    .routine h1 {
      padding-right: 210px;
      font-size: 52px;
      line-height: 1;
    }
    .list.card {
      padding: 6px 24px;
    }
    .routine > .card {
      margin-top: 24px;
      padding: 24px 28px;
    }
    .common {
      gap: 18px 44px;
      margin-bottom: 26px;
    }
    .common label :global(:is(select, input)) {
      height: 48px;
      font-size: 32px;
    }
    .common label :global(input) {
      width: 98px;
    }
    /* Beside the name of the routine. */
    .play {
      z-index: 1;
      grid-area: 2 / 2;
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
