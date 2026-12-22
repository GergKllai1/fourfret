<script lang="ts">
  import type { Item } from '../lib/data'
  import { buildLoop, exerciseTitle } from '../lib/music/exercises'
  import { itemSeconds, lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'
  import Fretboard from './Fretboard.svelte'

  let { item }: { item: Item } = $props()

  const maxFret = $derived(store.data.settings.maxFret)
  const loop = $derived(buildLoop(item.exercise, maxFret, store.data.fingerings))
  const text = $derived(exerciseTitle(loop.exercise))
  const length = $derived(lengthText([itemSeconds(item, maxFret, store.data.fingerings)]))
  const climbs = $derived(item.climb && item.climb.target > item.bpm)
</script>

<span class="summary">
  <Fretboard mini shape={loop.shape} root={loop.exercise.kind === 'scale' ? loop.exercise.root : null} {maxFret} />
  <span>
    <strong>{text.title}</strong>
    <span class="dim">{text.about}</span>
    <b>
      {#if climbs}{item.bpm} to {item.climb!.target} BPM, {length}
      {:else if item.climb || !item.loops}{item.bpm} BPM, {length.toLowerCase()}
      {:else}{item.loops} loops at {item.bpm} BPM, {length}{/if}
    </b>
  </span>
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
  }
</style>
