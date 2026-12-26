<script lang="ts">
  import { notate, paginate } from '../lib/music/notation'
  import type { TimedNote } from '../lib/music/exercises'
  import { STRING_NAMES } from '../lib/music/scales'

  interface Props {
    notes: TimedNote[]
    /** The highlighted note, or -1 for none, which shows them all in one scrolling row. */
    index: number
    /** Draws the strings closer together. */
    compact?: boolean
  }
  let { notes, index, compact = false }: Props = $props()

  const LEFT = 26
  const STEM = 14
  const ROW = $derived(compact ? 24 : 32)
  const TOP = $derived(compact ? 13 : 20)
  const radius = $derived(compact ? 12 : 15)

  const marks = $derived(notate(notes))
  const stemTop = $derived(TOP + 3 * ROW + radius + 2)
  const height = $derived(stemTop + STEM + (marks.some(m => m.triplet) ? 14 : 3))

  let width = $state(320)
  const room = $derived(width - LEFT)
  const all = $derived(index < 0)
  const pages = $derived(all ? [0] : paginate(marks, Math.floor(room / (2 * radius + 7))))
  const first = $derived(pages.findLast(start => start <= index) ?? 0)
  const next = $derived(pages.find(start => start > first) ?? notes.length)
  const longest = $derived(Math.max(...pages.map((start, i) => (pages[i + 1] ?? notes.length) - start)))
  const gap = $derived(all ? 46 : Math.min(64, room / longest))
  const shown = $derived(notes.slice(first, next))
  const drawn = $derived(all ? Math.max(width, LEFT + notes.length * gap) : width)
</script>

<div class="tab" bind:clientWidth={width}>
  <svg width={drawn} {height} role="img" aria-label="Tab">
    {#each STRING_NAMES as name, string (name)}
      {const y = $derived(TOP + (3 - string) * ROW)}
      <text class="name" x="10" {y}>{name}</text>
      <line x1="24" x2={drawn} y1={y} y2={y} />
    {/each}
    {#each shown as note, i (first + i)}
      {const x = $derived(LEFT + (i + 0.5) * gap)}
      {const y = $derived(TOP + (3 - note.string) * ROW)}
      {const on = $derived(first + i === index)}
      {const mark = $derived(marks[first + i])}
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
      </g>
      <g class={['note', { on }]}>
        <circle cx={x} cy={y} r={radius} />
        <text {x} {y}>{note.fret}</text>
      </g>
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
    font-size: 19px;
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
</style>
