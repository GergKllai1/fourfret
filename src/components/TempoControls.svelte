<script lang="ts">
  import { clampBpm, EVERY_LOOPS, LOOPS, MAX_BPM, MIN_BPM, STEPS, targetsAbove, USUAL_CLIMB, type Climb } from '../lib/data'
  import { loopsText } from '../lib/routines'
  import NumberSelect from './NumberSelect.svelte'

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
    <div class="climb">
      {#if loops !== undefined}
        <NumberSelect label="Speed up by" options={STEPS} value={climb.step} text={n => `+${n} BPM`} onchange={step => onclimb({ ...climb, step })} />
        <NumberSelect label="Every" options={EVERY_LOOPS} value={climb.everyLoops} text={loopsText} onchange={everyLoops => onclimb({ ...climb, everyLoops })} />
      {/if}
      <NumberSelect label="Speed up to" options={targetsAbove(bpm)} value={climb.target} text={n => (loops === undefined ? `To ${n} BPM` : `To ${n}`)} onchange={target => onclimb({ ...climb, target })} />
    </div>
  {:else if loops !== undefined}
    <NumberSelect label="How long" options={[...LOOPS, 0]} value={loops ?? 0} text={loopsText} onchange={count => onloops?.(count || null)} />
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
    font-size: var(--huge);
    font-weight: 700;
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
    border-radius: var(--corner);
    background: var(--soft);
  }
  .switch button {
    box-shadow: none;
    border-radius: calc(var(--corner) - 3px);
    background: none;
  }
  .switch [aria-pressed='true'] {
    background: var(--ink);
    color: var(--paper);
    font-weight: 600;
  }
  .mode {
    display: grid;
    gap: 8px;
  }
  .mode :global(select) {
    width: 100%;
  }
  .climb {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 8px;
  }
  @media (max-width: 899px) {
    input {
      min-height: 42px;
    }
  }
  @media (max-width: 899px) and (max-height: 720px) {
    .mode.tight {
      display: contents;
    }
    .mode.tight > :global(:not(.switch)) {
      grid-column: 1 / -1;
    }
    .tight .switch button {
      padding: 0 2px;
      font-size: var(--small);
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
    }
  }
</style>
