<script lang="ts">
  import { MAX_BPM, MIN_BPM, type Climb } from '../lib/data'
  import { withCurrent } from '../lib/routines'
  import { store } from '../lib/store.svelte'
  import ClimbFields from './ClimbFields.svelte'

  interface Props {
    bpm: number
    climb: Climb | null
    loops: number | null
    /** What Speed up starts with. */
    usual?: Climb
    onbpm: (bpm: number) => void
    onclimb: (climb: Climb | null) => void
    onloops: (loops: number | null) => void
    /** On short phones, lays the parts out in the two columns of the parent grid. */
    tight?: boolean
  }
  let { bpm, climb, loops, usual = store.data.settings.climb, onbpm, onclimb, onloops, tight = false }: Props = $props()

  let dialog: HTMLDialogElement
  let repeat: ReturnType<typeof setTimeout> | undefined
  let repeated = false
  const change = (value: number) => onbpm(Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(value))))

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
    <button class="plan" onclick={() => dialog.showModal()}>
      +{climb.step} every {climb.everyLoops === 1 ? 'loop' : `${climb.everyLoops} loops`} to {climb.target}, then {climb.lastLoops} more ▾
    </button>
  {:else}
    <select
      class="plan"
      aria-label="How long"
      value={loops ?? ''}
      onchange={e => onloops(Number(e.currentTarget.value) || null)}
    >
      {#each withCurrent([5, 10, 20, 40], loops ?? 20) as count (count)}
        <option value={count}>{count === 1 ? '1 loop' : `${count} loops`}</option>
      {/each}
      <option value="">Until I stop</option>
    </select>
  {/if}
</div>

<dialog bind:this={dialog} aria-label="Speed up">
  <h2>Speed up</h2>
  <div class="fields">
    <ClimbFields climb={climb ?? usual} onchange={onclimb} />
  </div>
  <form method="dialog"><button class="primary">Done</button></form>
</dialog>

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
    border-radius: 25px;
    background: var(--soft);
  }
  .switch button {
    background: none;
  }
  .switch [aria-pressed='true'] {
    background: var(--ink);
    color: var(--card);
    font-weight: 700;
  }
  .plan {
    width: 100%;
    margin-top: 8px;
    padding: 0 8px;
    text-align: center;
    text-align-last: center;
    white-space: nowrap;
  }
  @media (max-width: 359px) {
    button.plan {
      padding: 0;
      font-size: 14px;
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
      width: 44px;
      height: 44px;
    }
    .tight label {
      min-width: 0;
    }
    .tight label span {
      display: none;
    }
    .tight input {
      width: 100%;
      min-height: 44px;
      font-size: clamp(28px, 9vw, 34px);
    }
    .tight .plan {
      margin: 0;
    }
    .tight button.plan {
      font-size: 13px;
      line-height: 1.2;
      white-space: normal;
    }
  }
  .fields {
    display: grid;
    gap: 10px;
    margin: 12px 0 18px;
  }
  form button {
    width: 100%;
  }
</style>
