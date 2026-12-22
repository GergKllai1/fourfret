<script lang="ts">
  import ExerciseSummary from '../components/ExerciseSummary.svelte'
  import Volume from '../components/Volume.svelte'
  import { href } from '../lib/router.svelte'
  import { itemSeconds, lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  const choices = $derived(store.warmUpChoices)
  const chosen = $derived(choices.filter(c => c.chosen).map(c => c.item))
  const length = $derived(
    lengthText(chosen.map(item => itemSeconds(item, store.data.settings.maxFret, store.data.fingerings))),
  )
  const HANDS = ['Plucking hand', 'Fretting hand', 'Both hands', 'Your own'] as const
</script>

<main>
  <nav>
    <a class="link" href={href({ name: 'home' })}>Home</a>
    <Volume />
  </nav>
  <h1>Your warm-up</h1>
  <p>
    Loosen your shoulders, arms and hands first. Then start slowly and gently, and stop if anything hurts. Five to ten
    minutes is plenty.
  </p>

  {#each HANDS as hand (hand)}
    {const group = $derived(choices.filter(c => c.hand === hand))}
    {#if group.length || hand === 'Your own'}
      <section>
        <h2>{hand}</h2>
        {#each group as { item, chosen } (item.id)}
          <div class="card">
            <label>
              <input
                type="checkbox"
                checked={chosen}
                onchange={e => store.chooseWarmUp(item.id, e.currentTarget.checked)}
              />
              <ExerciseSummary {item} />
            </label>
            {#if hand === 'Your own'}
              <a class="link" href={href({ name: 'write', routineId: 'warm-up', exerciseId: item.id })}>Change</a>
            {/if}
          </div>
        {/each}
        {#if hand === 'Your own'}
          <a class="button" href={href({ name: 'write', routineId: 'warm-up', exerciseId: 'new' })}>Write your own</a>
        {/if}
      </section>
    {/if}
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
