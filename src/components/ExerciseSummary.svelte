<script lang="ts">
  import type { Item } from '../lib/data'
  import { exerciseTitle } from '../lib/music/exercises'
  import { lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'
  import Fretboard from './Fretboard.svelte'

  /** `lengthAside` shows how long it takes at the end of the row. */
  let { item, lengthAside = false }: { item: Item; lengthAside?: boolean } = $props()

  const loop = $derived(store.loop(item.exercise))
  const text = $derived(exerciseTitle(loop.exercise))
  const length = $derived(lengthText([store.seconds(item)]))
  const climbs = $derived(item.climb && item.climb.target > item.bpm)
</script>

<span class={['summary', { aside: lengthAside }]}>
  <Fretboard mini shape={loop.shape} key={loop.exercise.kind === 'scale' ? loop.exercise : null} maxFret={store.data.settings.maxFret} />
  <span>
    <strong>{text.title}</strong>
    <span class="dim">{text.about}</span>
    <b>
      {#if climbs}{item.bpm} to {item.climb!.target} BPM
      {:else if item.climb || !item.loops}{item.bpm} BPM
      {:else}{item.loops} loops at {item.bpm} BPM{/if}{#if !lengthAside}, {length.toLowerCase()}{/if}
    </b>
  </span>
  {#if lengthAside}<span class="length">{length}</span>{/if}
</span>

<style>
  .summary {
    display: grid;
    grid-template-columns: 104px 1fr;
    align-items: center;
    gap: 14px;
    width: 100%;
    font-size: 15px;
    line-height: 1.3;
  }
  .aside {
    grid-template-columns: 104px 1fr auto;
  }
  .length {
    max-width: 4.5em;
    font-size: 17px;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
  .summary span > * {
    display: block;
  }
  strong {
    font-size: 17px;
  }
  b {
    margin-top: 3px;
    font-weight: 600;
  }
  @media (min-width: 900px) {
    .summary {
      grid-template-columns: 170px 1fr;
      gap: 20px;
    }
    .aside {
      grid-template-columns: 170px 1fr auto;
    }
  }
</style>
