<script lang="ts">
  import { clampBpm, MAX_BPM, MIN_BPM, USUAL_CLIMB, type Climb } from '../lib/data'
  import { withCurrent } from '../lib/routines'
  import ClimbPlan from './ClimbPlan.svelte'

  interface Props {
    bpm: number
    climb: Climb | null
    /** Left out for the metronome, which counts bars and plays until it's stopped. */
    loops?: number | null
    /** What Speed up starts with. */
    usual?: Climb
    onbpm: (bpm: number) => void
    onclimb: (climb: Climb | null) => void
    onloops?: (loops: number | null) => void
    /** On short phones, lays the parts out in the two columns of the parent grid. */
    tight?: boolean
  }
  let { bpm, climb, loops, usual = USUAL_CLIMB, onbpm, onclimb, onloops, tight = false }: Props = $props()

  let repeat: ReturnType<typeof setTimeout> | undefined
  let repeated = false
  const change = (value: number) => onbpm(clampBpm(value))

  function hold(step: number) {
    release()
    repeated = false
    const again = () => {
      repeated = true
      change(bpm + step)
      repeat = setTimeout(again, 70)
    }
    repeat = setTimeout(again, 450)
  }
  // Letting go after a long press also fires a click.
  function step(by: number) {
    if (!repeated) change(bpm + by)
    repeated = false
  }
  function release() {
    clearTimeout(repeat)
  }
  function typed(event: Event & { currentTarget: HTMLInputElement }) {
    const value = event.currentTarget.valueAsNumber
    if (!Number.isNaN(value)) change(value)
    event.currentTarget.value = String(bpm)
  }
  $effect(() => release)
</script>

<svelte:window onpointerup={release} onpointercancel={release} />

<div class={['tempo', { tight }]}>
  <button class="round" aria-label="Slower" onpointerdown={() => hold(-1)} onclick={() => step(-1)}>−</button>
  <label>
    <input type="number" inputmode="numeric" min={MIN_BPM} max={MAX_BPM} value={bpm} onchange={typed} aria-label="Tempo" />
    <span class="dim">BPM</span>
  </label>
  <button class="round" aria-label="Faster" onpointerdown={() => hold(1)} onclick={() => step(1)}>+</button>
</div>

<div class={['mode', { tight }]}>
  <div class="switch" role="group" aria-label="Tempo mode">
    <button aria-pressed={!climb} onclick={() => climb && onclimb(null)}>Keep tempo</button>
    <button aria-pressed={!!climb} onclick={() => climb || onclimb({ ...usual })}>Speed up</button>
  </div>
  {#if climb}
    <ClimbPlan {bpm} {climb} bars={loops === undefined} onchange={change => onclimb({ ...climb, ...change })} />
  {:else if loops !== undefined}
    <select
      aria-label="How long"
      value={loops ?? ''}
      onchange={e => onloops?.(Number(e.currentTarget.value) || null)}
    >
      {#each withCurrent([5, 10, 20, 40], loops ?? 20) as count (count)}
        <option value={count}>{count === 1 ? '1 loop' : `${count} loops`}</option>
      {/each}
      <option value="">Until I stop</option>
    </select>
  {/if}
</div>

<style>
  .tempo {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  label {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }
  input {
    box-shadow: none;
    width: 92px;
    min-height: 48px;
    padding: 0;
    background: none;
    text-align: center;
    font-size: 44px;
    font-weight: 800;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    appearance: textfield;
  }
  input::-webkit-inner-spin-button {
    appearance: none;
  }
  .switch {
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 3px;
    border-radius: 5px;
    background: var(--soft);
  }
  .switch button {
    box-shadow: none;
    border-radius: 3px;
    background: none;
  }
  .switch [aria-pressed='true'] {
    background: var(--ink);
    color: var(--paper);
    font-weight: 700;
  }
  .mode {
    display: grid;
    gap: 8px;
  }
  select {
    width: 100%;
  }
  @media (max-width: 899px) {
    input {
      min-height: 42px;
      font-size: 38px;
    }
  }
  @media (max-width: 899px) and (max-height: 720px) {
    .mode.tight {
      display: contents;
    }
    .tight .switch {
      grid-column: 1 / -1;
    }
    .tempo.tight {
      gap: 2px;
    }
    .tight .round {
      width: 40px;
      height: 40px;
    }
    .tight label {
      min-width: 0;
    }
    .tight label span {
      display: none;
    }
    .tight input {
      width: 100%;
      font-size: clamp(28px, 9vw, 34px);
    }
    .tight :global(button.plan) {
      font-size: 13px;
    }
  }
</style>
