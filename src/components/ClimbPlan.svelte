<script lang="ts">
  import { targetsAbove, type Climb } from '../lib/data'
  import { withCurrent, type Common } from '../lib/routines'

  interface Props {
    /** The target can only be faster than this. */
    bpm: number
    /** Null where the exercises differ. */
    climb: Common<Climb>
    onchange: (change: Partial<Climb>) => void
    /** For the metronome: counts bars, and stays at the last tempo. */
    bars?: boolean
  }
  let { bpm, climb, onchange, bars = false }: Props = $props()

  let dialog: HTMLDialogElement
  const unit = $derived(bars ? 'bar' : 'loop')
  const times = (loops: number) => (loops === 1 ? `1 ${unit}` : `${loops} ${unit}s`)
  const fields: { key: keyof Climb; label: string; options: number[]; text: (value: number) => string }[] = $derived([
    { key: 'step', label: 'Speed up by', options: [2, 5, 10], text: step => `${step} BPM` },
    { key: 'everyLoops', label: 'Every', options: [1, 2, 4, 8], text: times },
    { key: 'target', label: 'Until', options: targetsAbove(bpm), text: target => `${target} BPM` },
    { key: 'lastLoops', label: 'Then play', options: [1, 2, 4, 8, 16], text: times },
  ])
</script>

<button class="plan menu" onclick={() => dialog.showModal()}>
  {#if climb.step === null || climb.target === null}
    Mixed ways of speeding up
  {:else}
    +{climb.step} {climb.everyLoops === null ? 'at a time' : climb.everyLoops === 1 ? `every ${unit}` : `every ${climb.everyLoops} ${unit}s`} to {climb.target}
  {/if}
</button>

<dialog bind:this={dialog} aria-label="Speed up">
  <h2>Speed up</h2>
  <div>
    {#each fields.filter(f => !bars || f.key !== 'lastLoops') as { key, label, options, text } (key)}
      {const value = $derived(climb[key])}
      <label class="field">
        {label}
        <select value={value ?? ''} onchange={e => onchange({ [key]: Number(e.currentTarget.value) })}>
          {#if value === null}<option value="" disabled>Mixed</option>{/if}
          {#each value === null ? options : withCurrent(options, value) as option (option)}
            <option value={option}>{text(option)}</option>
          {/each}
        </select>
      </label>
    {/each}
  </div>
  <form method="dialog"><button class="strong">Done</button></form>
</dialog>

<style>
  .plan {
    width: 100%;
    line-height: 1.2;
    text-wrap: balance;
  }
  div {
    display: grid;
    gap: 10px;
    margin: 12px 0 18px;
  }
</style>
