<script lang="ts">
  import About from './components/About.svelte'
  import { pageFor } from './lib/pages'
  import { router, type Screen } from './lib/router.svelte'
  import { store } from './lib/store.svelte'
  import ChooseExercises from './screens/ChooseExercises.svelte'
  import Ear from './screens/Ear.svelte'
  import Find from './screens/Find.svelte'
  import Home from './screens/Home.svelte'
  import Metronome from './screens/Metronome.svelte'
  import Play from './screens/Play.svelte'
  import Practice from './screens/Practice.svelte'
  import Scale from './screens/Scale.svelte'
  import Settings from './screens/Settings.svelte'

  /** The screen to draw while building, when there is no address to follow. */
  let { still }: { still?: Screen } = $props()

  const screen = $derived(still ?? router.screen)
  const page = $derived(pageFor(screen))
</script>

<svelte:head><title>{page?.title ?? 'Fourfret'}</title></svelte:head>

{#if store.notice}
  <div class="notice panel" role="status">
    <span>{store.notice}</span>
    <button onclick={store.dismissNotice}>Close</button>
  </div>
{/if}

{#if still?.name === 'ear' || still?.name === 'find'}
  <!-- These start with a random question. -->
  <main class="still"><h1>{page?.name}</h1></main>
{:else if screen.name === 'play'}
  <Play routineId={screen.routineId} item={screen.item} />
{:else if screen.name === 'settings'}
  <Settings />
{:else if screen.name === 'ear'}
  <Ear />
{:else if screen.name === 'metronome'}
  <Metronome />
{:else if screen.name === 'find'}
  <Find />
{:else if screen.name === 'scale'}
  <Scale scale={screen.scale} />
{:else if screen.name === 'choose'}
  <ChooseExercises routineId={screen.routineId} />
{:else if screen.name === 'practice' || screen.name === 'routine'}
  <Practice routineId={screen.name === 'routine' ? screen.routineId : undefined} />
{:else}
  <Home />
{/if}

{#if page && screen.name !== 'home'}<About {page} />{/if}

<style>
  .still {
    min-height: 100dvh;
    padding: 60px 16px 0;
  }
  .notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 16px;
    background: var(--card);
  }
</style>
