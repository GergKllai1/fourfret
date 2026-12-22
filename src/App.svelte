<script lang="ts">
  import { router } from './lib/router.svelte'
  import { store } from './lib/store.svelte'
  import Adjust from './screens/Adjust.svelte'
  import EditRoutine from './screens/EditRoutine.svelte'
  import Home from './screens/Home.svelte'
  import Play from './screens/Play.svelte'
  import Settings from './screens/Settings.svelte'
  import WarmUp from './screens/WarmUp.svelte'
  import WriteExercise from './screens/WriteExercise.svelte'

  const screen = $derived(router.screen)
</script>

{#if store.notice}
  <div class="notice" role="status">
    <span>{store.notice}</span>
    <button onclick={store.dismissNotice}>Close</button>
  </div>
{/if}

{#if screen.name === 'play'}
  <Play routineId={screen.routineId} item={screen.item} />
{:else if screen.name === 'adjust'}
  {#key `${screen.routineId}/${screen.item}`}
    <Adjust routineId={screen.routineId} item={screen.item} />
  {/key}
{:else if screen.name === 'edit' && !store.isBuiltin(screen.routineId)}
  <EditRoutine routineId={screen.routineId} />
{:else if screen.name === 'write'}
  {#key screen.exerciseId}
    <WriteExercise routineId={screen.routineId} exerciseId={screen.exerciseId} />
  {/key}
{:else if screen.name === 'settings'}
  <Settings />
{:else if screen.name === 'warm-up'}
  <WarmUp />
{:else}
  <Home />
{/if}

<style>
  .notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 16px;
    background: var(--card);
  }
</style>
