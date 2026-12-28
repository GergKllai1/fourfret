<script lang="ts">
  import { tick } from 'svelte'
  import type { Routine } from '../lib/data'
  import { exerciseTitle } from '../lib/music/exercises'
  import { href } from '../lib/router.svelte'
  import { store } from '../lib/store.svelte'
  import ExerciseSummary from './ExerciseSummary.svelte'

  /** The exercises of a routine, which can be dragged into another order. */
  let { routine }: { routine: Routine } = $props()

  let list: HTMLOListElement
  let drag = $state<{ pointer: number; from: number; to: number; start: number; by: number; rows: DOMRect[] } | null>(null)

  const ids = $derived(routine.items.map(i => i.id).join())
  // Another tab or a link can change the list while dragging.
  $effect(() => {
    void routine.id
    void ids
    drag = null
  })

  const pageY = (event: PointerEvent) => event.clientY + scrollY

  function grab(event: PointerEvent, from: number) {
    if (drag || event.button !== 0) return
    ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
    const rows = [...list.children].map(row => row.getBoundingClientRect())
    drag = { pointer: event.pointerId, from, to: from, start: pageY(event), by: 0, rows }
  }
  function pull(event: PointerEvent) {
    if (drag?.pointer !== event.pointerId) return
    const { from, start, rows } = drag
    const by = Math.min(rows.at(-1)!.bottom - rows[from].bottom, Math.max(rows[0].top - rows[from].top, pageY(event) - start))
    const [top, bottom] = [rows[from].top + by, rows[from].bottom + by]
    const middle = (row: DOMRect) => row.top + row.height / 2
    const above = rows.filter((row, i) => i < from && top < middle(row)).length
    const below = rows.filter((row, i) => i > from && bottom > middle(row)).length
    drag.by = by
    drag.to = from - above + below
  }
  function drop(event: PointerEvent) {
    if (drag?.pointer !== event.pointerId) return
    const { from, to } = drag
    drag = null
    if (from !== to) store.move(routine.id, from, to)
  }

  function cancel(event: PointerEvent) {
    if (drag?.pointer === event.pointerId) drag = null
  }

  /** How far a row is from its own place while dragging. */
  function shift(i: number): number {
    if (!drag) return 0
    const { from, to, by, rows } = drag
    if (i === from) return by
    if (i > from && i <= to) return -rows[from].height
    if (i < from && i >= to) return rows[from].height
    return 0
  }

  async function onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }, from: number) {
    const to = from + ({ ArrowUp: -1, ArrowDown: 1 }[event.key] ?? 0)
    if (to === from) return
    event.preventDefault()
    if (drag || !routine.items[to]) return
    const handle = event.currentTarget
    store.move(routine.id, from, to)
    await tick()
    handle.focus()
  }
</script>

<ol bind:this={list} class={{ dragging: drag }}>
  {#each routine.items as item, i (item.id)}
    <li class={{ dragged: drag?.from === i }} style:translate="0 {shift(i)}px">
      <a href={href({ name: 'play', routineId: routine.id, item: i })}><ExerciseSummary {item} lengthAside /></a>
      {#if routine.items.length > 1}
        <button
          aria-label="Move {exerciseTitle(store.loop(item.exercise).exercise).title}, {i + 1} of {routine.items.length}. Use the up and down arrow keys."
          onpointerdown={event => grab(event, i)}
          onpointermove={pull}
          onpointerup={drop}
          onpointercancel={cancel}
          onkeydown={event => onkeydown(event, i)}
        >
          <svg viewBox="0 0 16 14" width="16" height="14" aria-hidden="true"><path d="M0 2h16M0 7h16M0 12h16" /></svg>
        </button>
      {/if}
    </li>
  {/each}
</ol>

<style>
  ol {
    margin: 0;
    padding: 0;
    border-bottom: 1px solid var(--hair);
    list-style: none;
  }
  li {
    position: relative;
    display: flex;
    align-items: center;
    border-top: 1px solid var(--hair);
    background: var(--card);
  }
  .dragging li {
    transition: translate 150ms;
  }
  .dragging .dragged {
    z-index: 1;
    background: var(--soft);
    transition: none;
  }
  a {
    flex: 1;
    min-width: 0;
    padding: 14px 0;
    text-decoration: none;
  }
  a:hover :global(strong) {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  button {
    align-self: stretch;
    flex: none;
    width: 44px;
    margin-right: -14px;
    padding: 0;
    background: none;
    cursor: grab;
    touch-action: none;
  }
  .dragging button {
    cursor: grabbing;
  }
  path {
    stroke: var(--dim);
    stroke-width: 2;
  }
  @media (prefers-reduced-motion: reduce) {
    .dragging li {
      transition: none;
    }
  }
</style>
