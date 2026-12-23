<script lang="ts">
  import { notate, paginate } from '../lib/music/notation'
  import { LENGTHS, type TabNote } from '../lib/music/tab'
  import { STRING_NAMES } from '../lib/music/scales'

  interface Props {
    /** The rhythm is drawn under notes that have a length. */
    notes: (Omit<TabNote, 'ticks'> & { ticks?: number })[]
    /** The highlighted note, or -1 for none, which shows them all in one scrolling row. */
    index: number
    /** Makes the notes tappable, writes out their lengths and shows them all in one scrolling row. */
    onselect?: (index: number) => void
    /** Draws the strings closer together. */
    compact?: boolean
  }
  let { notes, index, onselect, compact = false }: Props = $props()

  const LEFT = 26
  const STEM = 14
  const ROW = $derived(compact ? 24 : 32)
  const TOP = $derived(compact ? 13 : 20)
  const radius = $derived(compact ? 12 : 15)

  const marks = $derived(notate(notes.flatMap(({ ticks, rest }) => (ticks ? [{ ticks, rest }] : []))))
  const timed = $derived(marks.length > 0 && marks.length === notes.length)
  const stemTop = $derived(TOP + 3 * ROW + radius + 2)
  const beamsEnd = $derived(stemTop + STEM + (marks.some(m => m.triplet) ? 14 : 3))
  const height = $derived(timed ? beamsEnd + (onselect ? 20 : 0) : 3 * ROW + 2 * TOP)
  const lengthOf = (ticks?: number) => LENGTHS.find(l => l.ticks === ticks)?.short ?? ''
  const row = (note: Props['notes'][number]) => (note.rest ? 1.5 : 3 - note.string)

  let width = $state(320)
  const room = $derived(width - LEFT)
  const all = $derived(!!onselect || index < 0)
  const pages = $derived(all || !timed ? [0] : paginate(marks, Math.floor(room / (2 * radius + 7))))
  const first = $derived(pages.findLast(start => start <= index) ?? 0)
  const next = $derived(pages.find(start => start > first) ?? notes.length)
  const longest = $derived(Math.max(...pages.map((start, i) => (pages[i + 1] ?? notes.length) - start)))
  const gap = $derived(all ? 46 : Math.min(64, room / longest))
  const shown = $derived(notes.slice(first, next))
  const drawn = $derived(all ? Math.max(width, LEFT + notes.length * gap) : width)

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
      {const x = $derived(LEFT + (i + 0.5) * gap)}
      {const y = $derived(TOP + row(note) * ROW)}
      {const on = $derived(first + i === index)}
      {const mark = $derived(timed ? marks[first + i] : null)}
      {#if mark}
        <g class="rhythm">
          {#if mark.endsBar}<line class="bar" x1={x + gap / 2 - 1} x2={x + gap / 2 - 1} y1={TOP} y2={TOP + 3 * ROW} />{/if}
          {#if mark.stem}<line x1={x} x2={x} y1={stemTop + STEM * (1 - mark.stem)} y2={stemTop + STEM + 1} />{/if}
          {#if mark.dotted}<circle cx={x + 6} cy={stemTop + STEM - 1} r="2" />{/if}
          {#each mark.beams as reach, level (level)}
            {#if reach}
              <line class="beam" x1={x} x2={x + reach * gap} y1={stemTop + STEM - level * 5} y2={stemTop + STEM - level * 5} />
            {/if}
          {/each}
          {#if mark.triplet}<text class="name" {x} y={stemTop + STEM + 9}>3</text>{/if}
          {#if onselect}<text class="name" {x} y={beamsEnd + 9}>{lengthOf(note.ticks)}</text>{/if}
        </g>
      {/if}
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
          <rect x={x - gap / 2} y="0" width={gap} {height} />
          <circle cx={x} cy={y} r={radius} />
          <text class={{ rest: note.rest }} {x} {y}>{note.rest ? 'rest' : note.fret}</text>
        </g>
      {:else}
        <g class={['note', { on }]}>
          <circle cx={x} cy={y} r={radius} />
          <text class={{ rest: note.rest }} {x} {y}>{note.rest ? 'rest' : note.fret}</text>
        </g>
      {/if}
    {/each}
  </svg>
</div>

<style>
  .tab {
    width: 100%;
    overflow-x: scroll;
    overflow-y: hidden;
    padding-bottom: 6px;
  }
  svg {
    display: block;
  }
  line {
    stroke: var(--line);
    stroke-width: 1.5;
  }
  .rhythm line {
    stroke: var(--ink);
  }
  .rhythm .bar {
    stroke-width: 2;
  }
  .rhythm .beam {
    stroke-width: 3;
  }
  .rhythm circle {
    fill: var(--ink);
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
