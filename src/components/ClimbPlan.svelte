<script lang="ts">
  import type { Climb } from '../lib/data'
  import { withCurrent, type Common } from '../lib/routines'

  interface Props {
    /** Null where the exercises differ. */
    climb: Common<Climb>
    onchange: (change: Partial<Climb>) => void
  }
  let { climb, onchange }: Props = $props()

  let dialog: HTMLDialogElement
  const times = (loops: number) => (loops === 1 ? '1 loop' : `${loops} loops`)
  const TARGETS = Array.from({ length: 13 }, (_, i) => 80 + i * 10)
  const FIELDS: { key: keyof Climb; label: string; options: number[]; text: (value: number) => string }[] = [
    { key: 'step', label: 'Speed up by', options: [2, 5, 10], text: step => `${step} BPM` },
    { key: 'everyLoops', label: 'Every', options: [1, 2, 4, 8], text: times },
    { key: 'target', label: 'Until', options: TARGETS, text: target => `${target} BPM` },
    { key: 'lastLoops', label: 'Then play', options: [1, 2, 4, 8, 16], text: times },
  ]
</script>

<button class="plan" onclick={() => dialog.showModal()}>
  {#if Object.values(climb).includes(null)}
    Mixed ways of speeding up ▾
  {:else}
    +{climb.step} every {climb.everyLoops === 1 ? 'loop' : `${climb.everyLoops} loops`} to {climb.target}, then {climb.lastLoops} more ▾
  {/if}
</button>

<dialog bind:this={dialog} aria-label="Speed up">
  <h2>Speed up</h2>
  <div>
    {#each FIELDS as { key, label, options, text } (key)}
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
  <form method="dialog"><button class="primary">Done</button></form>
</dialog>

<style>
  .plan {
    width: 100%;
    padding: 0 8px;
    white-space: nowrap;
  }
  @media (max-width: 359px) {
    .plan {
      font-size: 14px;
      line-height: 1.2;
      white-space: normal;
    }
  }
  div {
    display: grid;
    gap: 10px;
    margin: 12px 0 18px;
  }
</style>
