<script lang="ts">
  import logo from '../assets/logo.svg'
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

  /** The main page, or one routine. */
  let { routineId }: { routineId?: string } = $props()

  const routine = $derived(routineId ? store.routine(routineId) : undefined)
  const items = $derived(routine?.items ?? [])
  const rhythms = $derived(routineId && readyMade(routineId)?.rhythms)
  const rhythm = $derived(commonRhythm(items))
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

<main class={{ start: !routine }}>
  <header class="bar">
    <h1><a href={href({ name: 'home' })}><img src={logo} alt="" />Fourfret</a></h1>
    <div>
      <a class="button round small" aria-label="Settings" title="Settings" href={href({ name: 'settings' })}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="8" pathLength="16" stroke-dasharray="1" />
        </svg>
      </a>
      <Volume />
    </div>
  </header>

  {#if !routine}
    <section class="intro">
      <h2>Free bass practice in your browser</h2>
      <p>
        Warm up, learn your scales and build up speed on a 4-string bass. You see every note on the fretboard and in a
        tab, with a click to keep you in time.
      </p>
      <p>
        Pick a routine or make your own. You can also train your ear by guessing the chords of a guitar loop, or play
        whatever you like to the metronome.
      </p>
    </section>
  {/if}

  <nav class="picker" aria-label="Practice, ear training, metronome and fretboard">
    <h2>Practice</h2>
    {#each store.routines as r (r.id)}
      {const length = $derived(r.items.length ? lengthText(r.items.map(store.seconds)) : 'Empty')}
      <a class="button tile" aria-current={r.id === routineId ? 'page' : undefined} href={href({ name: 'routine', routineId: r.id })}>
        <strong>{r.name}</strong>
        {#if readyMade(r.id)}<span>{readyMade(r.id)!.about}</span>{/if}
        <span>{length}</span>
      </a>
    {/each}
    <button class="tile new bare" onclick={create}>New routine</button>
    <h2>Ear training</h2>
    <a class="button tile" href={href({ name: 'ear' })}>
      <strong>Guess the chords</strong>
      <span>Name the key and the chords of a guitar loop, with your bass in hand</span>
    </a>
    <h2>Metronome</h2>
    <a class="button tile" href={href({ name: 'metronome' })}>
      <strong>Just the click</strong>
      <span>Keep one tempo, or speed up as you play</span>
    </a>
    <h2>Fretboard</h2>
    <a class="button tile" href={href({ name: 'find' })}>
      <strong>Find the note</strong>
      <span>Tap every place a note is on the neck</span>
    </a>
  </nav>

  {#if routine}
    <a class="button back all" href={href({ name: 'home' })}>All routines</a>
    <section class="routine">
      <div class="bar">
        <h2>{routine.name}</h2>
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
  {:else}
    <footer>
      <p>There is no account, and what you make stays on your device.</p>
      <p>
        I’m a beginner bassist who wanted a practice tool for myself.
        <a href="https://github.com/GergKllai1/fourfret">See the code on GitHub</a>
      </p>
    </footer>
  {/if}
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    max-width: 1100px;
    margin: 0 auto;
    padding: 12px 16px 0;
  }
  header div {
    display: flex;
    align-items: center;
    gap: 14px;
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
  .all {
    align-self: start;
  }
  h1 a {
    display: flex;
    align-items: center;
    gap: 8px;
    font: 42px/1 Yellowtail, cursive;
    letter-spacing: 0;
    text-decoration: none;
  }
  h1 img {
    height: 48px;
  }
  h2 {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .intro {
    display: grid;
    gap: 8px;
    max-width: 640px;
    margin-top: 12px;
  }
  .intro h2 {
    font-size: 33px;
    line-height: 1.02;
    letter-spacing: -0.025em;
    text-wrap: balance;
  }
  .picker {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
    margin: 20px 0;
  }
  .picker h2:not(:first-child) {
    margin-top: 14px;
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
    h1 a {
      font-size: 36px;
    }
    h1 img {
      height: 40px;
    }
    .intro h2 {
      font-size: 28px;
    }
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
  .all {
    margin: 10px 0 12px;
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
  footer {
    display: grid;
    gap: 8px;
    max-width: 640px;
    padding: 4px 0 calc(32px + env(safe-area-inset-bottom));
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
    main:not(.start) .picker {
      display: none;
    }
  }
  @media (min-width: 900px) {
    main {
      display: grid;
      grid-template: auto auto 1fr / 280px 1fr;
      column-gap: 40px;
      padding: 24px 40px 40px;
    }
    header {
      grid-column: 1 / -1;
      margin-bottom: 16px;
    }
    .picker {
      grid-area: 2 / 1 / 4;
      align-content: start;
      margin: 0;
    }
    .all {
      display: none;
    }
    .intro,
    .play {
      grid-area: 2 / 2;
    }
    .intro {
      margin: 0 0 24px;
    }
    .play {
      margin: 0;
      padding: 0 0 20px;
      z-index: 1;
    }
    .play::before {
      display: none;
    }
    footer,
    .routine {
      grid-area: 3 / 2;
    }
    footer {
      align-content: start;
    }
  }
</style>
