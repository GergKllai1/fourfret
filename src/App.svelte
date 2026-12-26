<script lang="ts">
  import { router } from './lib/router.svelte'
  import { store } from './lib/store.svelte'
  import ChooseExercises from './screens/ChooseExercises.svelte'
  import Ear from './screens/Ear.svelte'
  import Find from './screens/Find.svelte'
  import Home from './screens/Home.svelte'
  import Metronome from './screens/Metronome.svelte'
  import Play from './screens/Play.svelte'
  import Practice from './screens/Practice.svelte'
  import Settings from './screens/Settings.svelte'

  const screen = $derived(router.screen)
</script>

{#if store.notice}
  <div class="notice panel" role="status">
    <span>{store.notice}</span>
    <button onclick={store.dismissNotice}>Close</button>
  </div>
{/if}

{#if screen.name === 'play'}
  <Play routineId={screen.routineId} item={screen.item} />
{:else if screen.name === 'settings'}
  <Settings />
{:else if screen.name === 'ear'}
  <Ear />
{:else if screen.name === 'metronome'}
  <Metronome />
{:else if screen.name === 'find'}
  <Find />
{:else if screen.name === 'choose'}
  <ChooseExercises routineId={screen.routineId} />
{:else if screen.name === 'practice' || screen.name === 'routine'}
  <Practice routineId={screen.name === 'routine' ? screen.routineId : undefined} />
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
