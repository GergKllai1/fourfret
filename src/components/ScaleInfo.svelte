<script lang="ts">
  import { noteNames, scaleById, type ScaleId } from '../lib/music/scales'

  let { root, scale }: { root: number; scale: ScaleId } = $props()

  const STEP_NAMES = ['', 'half', 'whole', 'one and a half']
  let dialog: HTMLDialogElement
  const info = $derived(scaleById(scale))
  const names = $derived(noteNames(root, scale))
  const steps = $derived(info.intervals.map((from, i) => STEP_NAMES[(info.intervals[i + 1] ?? 12) - from]))
</script>

<button class="round" aria-label="About this scale" onclick={() => dialog.showModal()}>?</button>

<dialog bind:this={dialog} aria-label="About this scale">
  <h2>{names[0]} {info.label}</h2>
  <p>{info.sound}</p>
  <dl>
    <dt>Notes</dt>
    <dd>{names.join('  ')}</dd>
    <dt>Steps</dt>
    <dd>{steps.join(', ')}</dd>
    <dt>Use it for</dt>
    <dd>{info.use}</dd>
  </dl>
  <form method="dialog"><button>Close</button></form>
</dialog>

<style>
  .round {
    width: 44px;
    height: 44px;
    font-size: 18px;
    font-weight: 700;
  }
  h2 {
    margin-bottom: 8px;
  }
  dl {
    margin: 0 0 20px;
  }
  dt {
    margin-top: 12px;
    font-weight: 650;
  }
  dd {
    margin: 0;
    color: var(--dim);
    white-space: pre-wrap;
  }
  form button {
    width: 100%;
  }
</style>
