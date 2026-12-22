<script lang="ts">
  import type { Routine } from '../lib/data'
  import { href } from '../lib/router.svelte'
  import { itemSeconds, lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  const length = (routine: Routine) =>
    lengthText(routine.items.map(item => itemSeconds(item, store.data.settings.maxFret, store.data.fingerings)))
</script>

<main>
  <h1>Fourfret</h1>
  <ul>
    {#each store.routines as routine (routine.id)}
      <li>
        <a href={href({ name: 'play', routineId: routine.id, item: 0 })}>{routine.name}</a>
        <span class="dim">{length(routine)}</span>
      </li>
    {/each}
  </ul>
</main>
