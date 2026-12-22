<script lang="ts">
  import { router } from './lib/router.svelte'
  import { store } from './lib/store.svelte'
  import Adjust from './screens/Adjust.svelte'
  import Home from './screens/Home.svelte'
  import Play from './screens/Play.svelte'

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
