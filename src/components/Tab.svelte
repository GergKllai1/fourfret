<script lang="ts">
  import { LENGTHS, type TabNote } from '../lib/music/tab'
  import { STRING_NAMES } from '../lib/music/scales'

  interface Props {
    notes: (Omit<TabNote, 'ticks'> & { ticks?: number })[]
    /** The highlighted note, or -1 for none, which shows them all in one scrolling row. */
    index: number
    /** Makes the notes tappable and shows them all in one scrolling row. */
    onselect?: (index: number) => void
    /** Writes the length under each note. */
    rhythm?: boolean
    /** Draws the strings closer together. */
    compact?: boolean
  }
  let { notes, index, onselect, rhythm = false, compact = false }: Props = $props()

  const GAP = 46
  const LEFT = 44
  const ROW = $derived(compact ? 24 : 32)
  const TOP = $derived(compact ? 13 : 20)
  const radius = $derived(compact ? 12 : 15)

  const height = $derived(3 * ROW + 2 * TOP + (rhythm ? 22 : 0))
  const lengthOf = (ticks?: number) => LENGTHS.find(l => l.ticks === ticks)?.short ?? ''
  const row = (note: Props['notes'][number]) => (note.rest ? 1.5 : 3 - note.string)
  let width = $state(320)
  const perPage = $derived(Math.max(4, Math.floor((width - LEFT) / GAP)))
  const all = $derived(!!onselect || index < 0)
  const first = $derived(all ? 0 : Math.floor(index / perPage) * perPage)
  const shown = $derived(all ? notes : notes.slice(first, first + perPage))
  const drawn = $derived(all ? Math.max(width, LEFT + notes.length * GAP) : width)

  function pressed(event: KeyboardEvent, i: number) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onselect?.(i)
  }
</script>

<div class="tab" bind:clientWidth={width}>
  <svg width={drawn} {height} role={onselect ? 'group' : 'img'} aria-label="Tab">
    {#each STRING_NAMES as name, string (name)}
      {const y = $derived(TOP + (3 - string) * ROW)}
      <text class="name" x="10" {y}>{name}</text>
      <line x1="24" x2={drawn} y1={y} y2={y} />
    {/each}
    {#each shown as note, i (first + i)}
      {const x = $derived(LEFT + i * GAP + 4)}
      {const y = $derived(TOP + row(note) * ROW)}
      {const on = $derived(first + i === index)}
      {#if onselect}
        <g
          class={['note tap', { on }]}
          role="button"
          tabindex="0"
          aria-pressed={on}
          aria-label={note.rest ? `Note ${i + 1}: rest` : `Note ${i + 1}: ${STRING_NAMES[note.string]} string, fret ${note.fret}`}
          onclick={() => onselect(i)}
          onkeydown={event => pressed(event, i)}
        >
          <rect x={x - GAP / 2} y="0" width={GAP} {height} />
          <circle cx={x} cy={y} r={radius} />
          <text class={{ rest: note.rest }} {x} {y}>{note.rest ? 'rest' : note.fret}</text>
        </g>
      {:else}
        <g class={['note', { on }]}>
          <circle cx={x} cy={y} r={radius} />
          <text class={{ rest: note.rest }} {x} {y}>{note.rest ? 'rest' : note.fret}</text>
        </g>
      {/if}
      {#if rhythm}<text class="name" {x} y={height - 17}>{lengthOf(note.ticks)}</text>{/if}
    {/each}
  </svg>
</div>

<style>
  .tab {
    width: 100%;
    overflow-x: scroll;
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
  .note .rest {
    font-size: 13px;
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
