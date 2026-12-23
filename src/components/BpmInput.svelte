<script lang="ts">
  import { MAX_BPM, MIN_BPM } from '../lib/data'

  interface Props {
    /** Null when it isn't one tempo. */
    value: number | null
    label: string
    onchange: (bpm: number) => void
  }
  let { value, label, onchange }: Props = $props()

  function typed(event: Event & { currentTarget: HTMLInputElement }) {
    const bpm = Math.round(event.currentTarget.valueAsNumber)
    if (!Number.isNaN(bpm)) onchange(Math.min(MAX_BPM, Math.max(MIN_BPM, bpm)))
    event.currentTarget.value = String(value ?? '')
  }
</script>

<input
  type="number"
  inputmode="numeric"
  min={MIN_BPM}
  max={MAX_BPM}
  aria-label={label}
  placeholder="Mixed"
  value={value ?? ''}
  onchange={typed}
/>

<style>
  input {
    min-width: 0;
  }
</style>
