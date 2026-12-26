<script lang="ts">
  import { targetsAbove } from '../lib/data'
  import { withCurrent } from '../lib/routines'

  interface Props {
    /** The target can only be faster than this. */
    bpm: number
    /** Null where the exercises differ. */
    target: number | null
    onchange: (target: number) => void
  }
  let { bpm, target, onchange }: Props = $props()

  const options = $derived(target === null ? targetsAbove(bpm) : withCurrent(targetsAbove(bpm), target))
</script>

<select aria-label="Speed up to" value={target ?? ''} onchange={e => onchange(Number(e.currentTarget.value))}>
  {#if target === null}<option value="" disabled>Mixed</option>{/if}
  {#each options as option (option)}<option value={option}>Up to {option} BPM</option>{/each}
</select>
