<script lang="ts">
  import ExerciseSummary from '../components/ExerciseSummary.svelte'
  import Volume from '../components/Volume.svelte'
  import { readyMade } from '../lib/builtins'
  import { href, routineScreen } from '../lib/router.svelte'
  import { lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  let { routineId }: { routineId: string } = $props()

  const routine = $derived(readyMade(routineId)!)
  const choices = $derived(store.choices(routineId))
  const groups = $derived([...new Set(choices.map(c => c.group))])
  const chosen = $derived(choices.filter(c => c.chosen).map(c => c.item))
  const length = $derived(lengthText(chosen.map(store.seconds)))
</script>

<main>
  <nav>
    <a class="button back" href={href(routineScreen(routineId))}>{routine.name}</a>
    <Volume />
  </nav>
  <h1>{routine.heading}</h1>
  <p>{routine.intro}</p>

  {#each groups as group (group)}
    <section class="card">
      <h2>{group}</h2>
      {#each choices.filter(c => c.group === group) as { item, chosen } (item.id)}
        <label>
          <input
            type="checkbox"
            checked={chosen}
            onchange={e => store.choose(routineId, item.id, e.currentTarget.checked)}
          />
          <ExerciseSummary {item} />
        </label>
      {/each}
    </section>
  {/each}

  <div class="dock">
    <a class="button strong big" href={href(routineScreen(routineId))}>
      Done, {chosen.length === 1 ? '1 exercise' : `${chosen.length} exercises`}{chosen.length ? `, ${length.toLowerCase()}` : ''}
    </a>
  </div>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 720px;
    margin: 0 auto;
    padding: 8px 16px 0;
  }
  section {
    display: grid;
    padding: 14px 16px 8px;
  }
  h2 {
    margin-bottom: 12px;
  }
  label {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-top: 1px solid var(--hair);
    cursor: pointer;
  }
  label:has(:focus-visible) {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
  input {
    width: 24px;
    height: 24px;
    min-height: 24px;
    margin: 0;
    accent-color: var(--accent);
  }
  .dock {
    padding-top: 12px;
    background: var(--edge);
  }
  .dock::before {
    display: none;
  }
</style>
