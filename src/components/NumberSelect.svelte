<script lang="ts">
  import { withCurrent } from '../lib/routines'

  interface Props {
    label: string
    options: number[]
    /** Null where the exercises differ. */
    value: number | null
    text: (option: number) => string
    onchange: (value: number) => void
  }
  let { label, options, value, text, onchange }: Props = $props()
</script>

<select aria-label={label} value={value ?? ''} onchange={e => onchange(Number(e.currentTarget.value))}>
  {#if value === null}<option value="" disabled>Mixed</option>{/if}
  {#each value === null ? options : withCurrent(options, value) as option (option)}<option value={option}>{text(option)}</option>{/each}
</select>
