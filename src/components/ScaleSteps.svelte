<script lang="ts">
  import { noteNames, scaleById, stepNames, type ScaleId } from '../lib/music/scales'

  /** The notes of a scale up to the octave, spaced as on one string, with the step between each two. */
  let { root, scale }: { root: number; scale: ScaleId } = $props()

  const names = $derived(noteNames(root, scale))
  const steps = $derived(stepNames(scale))
  const places = $derived([...scaleById(scale).intervals, 12])
  const left = (semitones: number) => `${(semitones / 12) * 100}%`
</script>

<ol aria-label="Steps of the scale">
  {#each places as place, i (place)}
    <li>
      <b class={{ root: place % 12 === 0 }} style:left={left(place)}>{names[i % names.length]}</b>
      {#if steps[i]}<span style:left={left((place + places[i + 1]) / 2)}>{steps[i]}</span>{/if}
    </li>
  {/each}
</ol>

<style>
  ol {
    position: relative;
    height: 56px;
    margin: 0 17px 18px;
    padding: 0;
    list-style: none;
  }
  ol::before {
    content: '';
    position: absolute;
    inset: 15px 0 auto;
    height: 3px;
    background: var(--ink);
  }
  b,
  span {
    position: absolute;
    translate: -50% 0;
    white-space: nowrap;
  }
  b {
    display: grid;
    place-items: center;
    width: 33px;
    height: 33px;
    border-radius: 50%;
    background: var(--ink);
    color: var(--paper);
    font-size: 16px;
    line-height: 1;
  }
  .root {
    background: var(--accent);
    color: var(--on-accent);
  }
  span {
    top: 37px;
    color: var(--dim);
    font-size: 17px;
    line-height: 1.2;
  }
  @media (max-width: 899px) {
    ol {
      height: 46px;
      margin: 0 12px 12px;
    }
    ol::before {
      top: 11px;
    }
    b {
      width: 24px;
      height: 24px;
      font-size: 13px;
    }
    span {
      top: 27px;
      font-size: 15px;
    }
  }
</style>
