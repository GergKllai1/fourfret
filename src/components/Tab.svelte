<script lang="ts">
  import type { FretNote } from '../lib/music/routes'
  import { STRING_NAMES } from '../lib/music/scales'

  interface Props {
    notes: FretNote[]
    /** The highlighted note, or -1 for none. */
    index: number
    /** Makes the notes tappable and shows them all in one scrolling row. */
    onselect?: (index: number) => void
  }
  let { notes, index, onselect }: Props = $props()

  const GAP = 46
  const LEFT = 44
  const ROW = 32
  const TOP = 20

  let width = $state(320)
  const perPage = $derived(Math.max(4, Math.floor((width - LEFT) / GAP)))
  const first = $derived(onselect ? 0 : Math.floor(Math.max(0, index) / perPage) * perPage)
  const shown = $derived(onselect ? notes : notes.slice(first, first + perPage))
  const drawn = $derived(onselect ? LEFT + notes.length * GAP : width)

  function pressed(event: KeyboardEvent, i: number) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onselect?.(i)
  }
</script>

<div class="tab" bind:clientWidth={width}>
  <svg width={drawn} height={3 * ROW + 2 * TOP} role={onselect ? 'group' : 'img'} aria-label="Tab">
    {#each STRING_NAMES as name, string (name)}
      {const y = $derived(TOP + (3 - string) * ROW)}
      <text class="name" x="10" {y}>{name}</text>
      <line x1="24" x2={drawn} y1={y} y2={y} />
    {/each}
    {#each shown as note, i (first + i)}
      {const x = $derived(LEFT + i * GAP + 4)}
      {const y = $derived(TOP + (3 - note.string) * ROW)}
      {const on = $derived(first + i === index)}
      {#if onselect}
        <g
          class={['note tap', { on }]}
          role="button"
          tabindex="0"
          aria-pressed={on}
          aria-label="Note {i + 1}: {STRING_NAMES[note.string]} string, fret {note.fret}"
          onclick={() => onselect(i)}
          onkeydown={event => pressed(event, i)}
        >
          <rect x={x - GAP / 2} y="0" width={GAP} height={3 * ROW + 2 * TOP} />
          <circle cx={x} cy={y} r="15" />
          <text {x} {y}>{note.fret}</text>
        </g>
      {:else}
        <g class={['note', { on }]}>
          <circle cx={x} cy={y} r="15" />
          <text {x} {y}>{note.fret}</text>
        </g>
      {/if}
    {/each}
  </svg>
</div>

<style>
  .tab {
    width: 100%;
    overflow-x: auto;
    overflow-y: hidden;
  }
  svg {
    display: block;
  }
  line {
    stroke: var(--line);
    stroke-width: 1.5;
  }
  .name {
    fill: var(--dim);
    font-size: 13px;
  }
  .note text {
    font-size: 17px;
  }
  .note circle {
    fill: var(--card);
  }
  .note.on circle {
    fill: var(--accent);
  }
  .note.on text {
    fill: var(--on-accent);
  }
  .tap {
    cursor: pointer;
  }
  .tap rect {
    fill: transparent;
  }
</style>
