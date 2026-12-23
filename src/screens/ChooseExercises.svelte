<script lang="ts">
  import ExerciseSummary from '../components/ExerciseSummary.svelte'
  import Volume from '../components/Volume.svelte'
  import { href } from '../lib/router.svelte'
  import { itemSeconds, lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  let { routineId }: { routineId: string } = $props()

  const OWN = 'Your own'
  const warmUp = $derived(routineId === 'warm-up')
  const choices = $derived(store.choices(routineId))
  const groups = $derived([...new Set([...choices.map(c => c.group), ...(warmUp ? [OWN] : [])])])
  const chosen = $derived(choices.filter(c => c.chosen).map(c => c.item))
  const length = $derived(
    lengthText(chosen.map(item => itemSeconds(item, store.data.settings.maxFret, store.data.fingerings))),
  )
</script>

<main>
  <nav>
    <a class="link" href={href({ name: 'home' })}>Home</a>
    <Volume />
  </nav>
  {#if warmUp}
    <h1>Your warm-up</h1>
    <p>
      Loosen your shoulders, arms and hands first. Then start slowly and gently, and stop if anything hurts. Five to ten
      minutes is plenty.
    </p>
  {:else if routineId === 'speed'}
    <h1>Speed</h1>
    <p>
      Every exercise starts slowly and speeds up. Stay loose: when it gets tense or uneven, hold the tempo or go back a
      little. Stop if anything hurts.
    </p>
  {:else}
    <h1>Learn a scale</h1>
    <p>
      Choose the ways you want to practise your scale. Start with one octave up and back, and add more as it gets easy.
      Three to five at a time is plenty.
    </p>
  {/if}

  {#each groups as group (group)}
    <section>
      <h2>{group}</h2>
      {#each choices.filter(c => c.group === group) as { item, chosen } (item.id)}
        <div class="card">
          <label>
            <input
              type="checkbox"
              checked={chosen}
              onchange={e => store.choose(routineId, item.id, e.currentTarget.checked)}
            />
            <ExerciseSummary {item} />
          </label>
          {#if group === OWN}
            <a class="link" href={href({ name: 'write', routineId, exerciseId: item.id })}>Change</a>
          {/if}
        </div>
      {/each}
      {#if group === OWN}
        <a class="button" href={href({ name: 'write', routineId, exerciseId: 'new' })}>Write your own</a>
      {/if}
    </section>
  {/each}

  <div class="done">
    <a class="button primary big" href={href({ name: 'home' })}>
      Done, {chosen.length === 1 ? '1 exercise' : `${chosen.length} exercises`}{chosen.length ? `, ${length.toLowerCase()}` : ''}
    </a>
  </div>
</main>

<style>
  main {
    display: grid;
    gap: 14px;
    max-width: 720px;
    margin: 0 auto;
    padding: 8px 16px 0;
  }
  nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  section {
    display: grid;
    gap: 8px;
    margin-top: 6px;
  }
  label {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 12px;
    padding: 10px 10px 10px 14px;
    cursor: pointer;
  }
  .card {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }
  .card label {
    flex: 1 1 360px;
    min-width: 0;
  }
  .card .link {
    margin: 0 16px 0 50px;
  }
  .card:has(:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  input {
    width: 24px;
    height: 24px;
    min-height: 24px;
    margin: 0;
    accent-color: var(--accent);
  }
  section .button {
    justify-self: start;
  }
  .done {
    position: sticky;
    bottom: 0;
    padding: 12px 0 calc(16px + env(safe-area-inset-bottom));
    background: var(--bg);
  }
  .done a {
    width: 100%;
  }
</style>
