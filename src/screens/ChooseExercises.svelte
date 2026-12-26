<script lang="ts">
  import ExerciseSummary from '../components/ExerciseSummary.svelte'
  import Volume from '../components/Volume.svelte'
  import { OWN_GROUP, readyMade } from '../lib/builtins'
  import { href } from '../lib/router.svelte'
  import { lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  let { routineId }: { routineId: string } = $props()

  const routine = $derived(readyMade(routineId)!)
  const choices = $derived(store.choices(routineId))
  const groups = $derived([...new Set([...choices.map(c => c.group), ...(routine.own ? [OWN_GROUP] : [])])])
  const chosen = $derived(choices.filter(c => c.chosen).map(c => c.item))
  const length = $derived(lengthText(chosen.map(store.seconds)))
</script>

<main>
  <nav>
    <a class="button back" href={href({ name: 'routine', routineId })}>{routine.name}</a>
    <Volume />
  </nav>
  <h1>{routine.heading}</h1>
  <p>{routine.intro}</p>

  {#each groups as group (group)}
    <section class="card">
      <h2>{group}</h2>
      {#each choices.filter(c => c.group === group) as { item, chosen } (item.id)}
        <div class="row">
          <label>
            <input
              type="checkbox"
              checked={chosen}
              onchange={e => store.choose(routineId, item.id, e.currentTarget.checked)}
            />
            <ExerciseSummary {item} />
          </label>
          {#if group === OWN_GROUP}
            <a class="button" href={href({ name: 'write', routineId, exerciseId: item.id })}>Change</a>
          {/if}
        </div>
      {/each}
      {#if group === OWN_GROUP}
        <a class="button" href={href({ name: 'write', routineId, exerciseId: 'new' })}>Write your own</a>
      {/if}
    </section>
  {/each}

  <div class="dock">
    <a class="button strong big" href={href({ name: 'routine', routineId })}>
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
    cursor: pointer;
  }
  .row {
    border-top: 1px solid var(--hair);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }
  .row label {
    flex: 1 1 360px;
    min-width: 0;
  }
  .row .button {
    margin: 8px 0;
  }
  .row:has(:focus-visible) {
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
  section .button {
    justify-self: start;
  }
</style>
