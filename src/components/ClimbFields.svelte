<script lang="ts">
  import type { Climb } from '../lib/data'
  import { withCurrent } from '../lib/routines'

  let { climb, onchange }: { climb: Climb; onchange: (climb: Climb) => void } = $props()

  const times = (loops: number) => (loops === 1 ? '1 loop' : `${loops} loops`)
  const TARGETS = Array.from({ length: 13 }, (_, i) => 80 + i * 10)
  const FIELDS: { key: keyof Climb; label: string; options: number[]; text: (value: number) => string }[] = [
    { key: 'step', label: 'Speed up by', options: [2, 5, 10], text: step => `${step} BPM` },
    { key: 'everyLoops', label: 'Every', options: [1, 2, 4, 8], text: times },
    { key: 'target', label: 'Until', options: TARGETS, text: target => `${target} BPM` },
    { key: 'lastLoops', label: 'Then play', options: [1, 2, 4, 8, 16], text: times },
  ]
</script>

{#each FIELDS as { key, label, options, text } (key)}
  <label>
    {label}
    <select value={climb[key]} onchange={e => onchange({ ...climb, [key]: Number(e.currentTarget.value) })}>
      {#each withCurrent(options, climb[key]) as value (value)}<option {value}>{text(value)}</option>{/each}
    </select>
  </label>
{/each}

<style>
  label {
    display: grid;
    grid-template-columns: minmax(0, 4fr) minmax(0, 5fr);
    align-items: center;
    gap: 12px;
  }
</style>
