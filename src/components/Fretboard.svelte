<script lang="ts">
  import { placeKey, type Mark } from '../lib/find/quiz.svelte'
  import type { FretNote } from '../lib/music/routes'
  import { noteName, pitchClass, STRING_NAMES, type ScaleId } from '../lib/music/scales'

  interface Props {
    shape: FretNote[]
    /** Marks the root and spells the notes. */
    key: { root: number; scale: ScaleId } | null
    maxFret: number
    current?: FretNote | null
    /** A small picture without numbers. */
    mini?: boolean
    /** Makes these spots tappable and shows the whole neck. */
    selectable?: (string: number, fret: number) => boolean
    onselect?: (string: number, fret: number) => void
    /** Shows only the notes of the shape among the tappable spots. */
    bare?: boolean
    /** With `selectable`: shows the open strings to this fret, filling the box instead of the whole neck. */
    upTo?: number
    /** The tappable spots that show their note, by `placeKey`. The others stay empty. */
    marks?: Record<string, Mark>
  }
  let { shape, key, maxFret, current = null, mini = false, selectable, onselect, bare = false, upTo, marks }: Props = $props()

  const STRINGS = [0, 1, 2, 3]
  const MARKED = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]
  const PAD = 0.14

  let boxWidth = $state(0)
  let boxHeight = $state(0)

  /** The tappable neck that keeps its size and scrolls. */
  const scrolls = $derived(!!selectable && upTo === undefined)

  const frets = $derived.by(() => {
    if (selectable) return { first: 1, last: upTo ?? maxFret }
    const fretted = shape.map(n => n.fret).filter(f => f > 0)
    if (fretted.length === 0) return { first: 1, last: 4 }
    return { first: Math.max(1, Math.min(...fretted) - 1), last: Math.max(...fretted, Math.min(maxFret, Math.max(...fretted) + 1)) }
  })
  const count = $derived(frets.last - frets.first + 1)
  const open = $derived(shape.some(n => n.fret === 0))
  const openRoom = $derived(mini ? 14 : 46)
  /** Between the nut and the first fret shown, when the open strings are further down the neck. */
  const gap = $derived(frets.first > 1 && open ? (mini ? 4 : 14) : 0)
  /** Room for open strings, or just for the nut. */
  const lead = $derived.by(() => {
    if (frets.first > 1) return gap && openRoom + gap
    if (selectable || open) return openRoom
    return mini ? 3 : 10
  })
  const size = $derived.by(() => {
    if (scrolls) return { width: lead + count * 48, height: 190 }
    return mini ? { width: 104, height: 56 } : { width: boxWidth, height: boxHeight }
  })
  const tightest = (length: number, breadth: number) =>
    Math.min((length - lead) / count, (breadth * (1 - 2 * PAD)) / 3)
  const vertical = $derived(
    !mini && !scrolls && tightest(size.height, size.width) >= tightest(size.width, size.height),
  )
  const along = $derived(vertical ? size.height : size.width)
  /** Beside the strings, so the notes never cover the fret numbers. */
  const numbers = $derived(mini || scrolls ? 0 : 14)
  const across = $derived((vertical ? size.width : size.height) - numbers)
  const pad = $derived(across * PAD)
  const fretGap = $derived((along - lead) / count)
  const stringGap = $derived((across - 2 * pad) / 3)
  const radius = $derived(
    mini
      ? Math.min(6, fretGap * 0.44, stringGap * 0.44)
      : Math.min(scrolls ? 13 : 22, fretGap * 0.42, stringGap * 0.42, pad * 0.62),
  )

  const place = (a: number, b: number) => (vertical ? { x: b, y: a } : { x: a, y: b })
  const middle = (fret: number) => (fret === 0 ? (lead - gap) / 2 : lead + (fret - frets.first + 0.5) * fretGap)
  const at = (string: number, fret: number) =>
    place(middle(fret), numbers + pad + (vertical ? string : 3 - string) * stringGap)
  const line = (from: { x: number; y: number }, to: { x: number; y: number }) =>
    ({ x1: from.x, y1: from.y, x2: to.x, y2: to.y })
  const isRoot = (note: FretNote) => pitchClass(note.string, note.fret) === key?.root

  const marked = $derived(MARKED.filter(f => f >= frets.first && f <= frets.last))
  const spots = $derived(
    selectable ? STRINGS.flatMap(string => Array.from({ length: frets.last + 1 }, (_, fret) => ({ string, fret }))) : [],
  )

  /** One fret by one string gap, so neighbours never overlap. */
  function tapArea(fret: number) {
    if (scrolls) return { width: 46, height: 46 }
    const length = fret === 0 ? lead : fretGap
    return vertical ? { width: stringGap, height: length } : { width: length, height: stringGap }
  }

  function pressed(event: KeyboardEvent, string: number, fret: number) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onselect?.(string, fret)
  }
</script>

<div class={['board', { mini, fill: !mini && !scrolls }]} bind:clientWidth={boxWidth} bind:clientHeight={boxHeight}>
  {#if size.width && size.height}
    <svg
      viewBox="0 0 {size.width} {size.height}"
      style={scrolls ? `width:${size.width}px;height:${size.height}px` : ''}
      role={selectable ? 'group' : 'img'}
      aria-hidden={mini}
      aria-label={current ? `${STRING_NAMES[current.string]} string, fret ${current.fret}` : 'Fretboard'}
    >
      {#each marked as fret (fret)}
        {#each fret % 12 === 0 ? [0.5, 2.5] : [1.5] as gap (gap)}
          {const p = $derived(place(middle(fret), numbers + pad + gap * stringGap))}
          <circle class="inlay" cx={p.x} cy={p.y} r={mini ? 2 : Math.min(8, fretGap * 0.15)} />
        {/each}
      {/each}
      {#each Array.from({ length: count + 1 }, (_, i) => i) as i (i)}
        {const a = $derived(lead + i * fretGap)}
        {const nut = $derived(i === 0 && frets.first === 1)}
        <line
          class={['fret', { nut }]}
          {...line(place(a, 0), place(a, numbers + across))}
          stroke-width={(nut ? 8 : 3) / (mini ? 2.5 : 1)}
        />
      {/each}
      {#if gap}
        <line
          class="fret nut"
          {...line(place(openRoom, 0), place(openRoom, numbers + across))}
          stroke-width={8 / (mini ? 2.5 : 1)}
        />
      {/if}
      {#each STRINGS as string (string)}
        {const b = $derived(numbers + pad + (vertical ? string : 3 - string) * stringGap)}
        <line
          class={['string', { used: current?.string === string && !selectable }]}
          {...line(place(0, b), place(along, b))}
          stroke-width={(6 - string * 1.2) / (mini ? 2.8 : 1)}
        />
      {/each}

      {#if !mini}
        {#each marked as fret (fret)}
          {const p = $derived(place(middle(fret), numbers ? 9 : pad * 0.3))}
          <text class="number" x={p.x} y={p.y} font-size={numbers ? 13 : pad * 0.42}>{fret}</text>
        {/each}
      {/if}

      {#each spots as { string, fret } (`${string}-${fret}`)}
        {const p = $derived(at(string, fret))}
        {const mark = $derived(marks?.[placeKey(string, fret)])}
        {const area = $derived(tapArea(fret))}
        {#if selectable?.(string, fret)}
          <g
            class={['spot', mark, {
              root: pitchClass(string, fret) === key?.root,
              hidden: marks ? !mark : bare && !shape.some(n => n.string === string && n.fret === fret),
            }]}
            role="button"
            tabindex="0"
            aria-label="{STRING_NAMES[string]} string, fret {fret}{mark ? `, ${noteName(string, fret, key)}, ${mark}` : ''}"
            onclick={() => onselect?.(string, fret)}
            onkeydown={event => pressed(event, string, fret)}
          >
            <rect x={p.x - area.width / 2} y={p.y - area.height / 2} width={area.width} height={area.height} />
            <circle cx={p.x} cy={p.y} r={radius} />
            {#if mark}
              <text x={p.x} y={p.y} font-size={radius * 0.95}>{noteName(string, fret, key)}</text>
              {#if mark === 'wrong'}<line x1={p.x - radius * 0.7} y1={p.y + radius * 0.5} x2={p.x + radius * 0.7} y2={p.y - radius * 0.5} />{/if}
            {/if}
          </g>
        {/if}
      {/each}

      {#if !selectable}
        {#each shape as note, i (i)}
          {const p = $derived(at(note.string, note.fret))}
          <g class={['dot', { root: isRoot(note) }]}>
            <circle cx={p.x} cy={p.y} r={radius} />
            {#if !mini}<text x={p.x} y={p.y} font-size={radius * 0.95}>{noteName(note.string, note.fret, key)}</text>{/if}
          </g>
        {/each}
      {/if}

      {#if current}
        {const p = $derived(at(current.string, current.fret))}
        <g class="now">
          <circle cx={p.x} cy={p.y} r={Math.min(radius * 1.18, current.fret ? Infinity : openRoom / 2)} />
          <text x={p.x} y={p.y} font-size={radius * 1.15}>{noteName(current.string, current.fret, key)}</text>
        </g>
      {/if}
    </svg>
  {/if}
</div>

<style>
  .board {
    width: fit-content;
    background: var(--board);
  }
  .fill {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }
  /* Out of the flow, so the drawing never holds the box open when it should shrink. */
  .fill svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .mini {
    width: auto;
    border-radius: 11px;
    overflow: hidden;
  }
  svg {
    display: block;
    background: var(--board);
  }
  .inlay {
    fill: var(--inlay);
  }
  .fret {
    stroke: var(--fret);
  }
  .nut {
    stroke: var(--inlay);
  }
  .string {
    stroke: var(--string);
  }
  .string.used {
    stroke: var(--accent);
  }
  .number {
    fill: var(--string);
  }
  .dot circle {
    fill: var(--dot);
    stroke: var(--fret);
    stroke-width: 2;
  }
  .dot.root circle {
    stroke: var(--accent);
    stroke-width: 3.5;
  }
  .mini .dot circle {
    fill: var(--string);
    stroke: none;
  }
  .mini .dot.root circle {
    fill: var(--accent);
  }
  .now circle {
    fill: var(--accent);
  }
  .now text {
    fill: var(--on-accent);
    font-weight: 800;
  }
  .now {
    pointer-events: none;
  }
  .spot {
    cursor: pointer;
    touch-action: manipulation;
  }
  .spot rect {
    fill: transparent;
  }
  .spot.hidden:not(:hover, :focus-visible) circle {
    opacity: 0;
  }
  .spot circle {
    fill: var(--dot);
    stroke: var(--fret);
    stroke-width: 2;
  }
  .spot.root circle {
    stroke: var(--accent);
    stroke-width: 3.5;
  }
  .spot.right circle {
    stroke: #8cc152;
    stroke-width: 4;
  }
  .spot.right text {
    fill: var(--on-action);
  }
  .spot.wrong circle {
    fill: var(--wrong);
    stroke: none;
  }
  .spot.wrong text,
  .spot.missed text {
    fill: var(--on-accent);
  }
  .spot.wrong line {
    stroke: var(--on-accent);
    stroke-width: 2;
  }
  .spot.missed circle {
    fill: var(--board);
    stroke: var(--string);
    stroke-dasharray: 5 4;
  }
</style>
