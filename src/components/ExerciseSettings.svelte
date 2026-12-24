<script lang="ts">
  import { readyMade } from '../lib/builtins'
  import {
    availablePatterns,
    changeScale,
    exerciseTitle,
    RHYTHMS,
    type Direction,
    type Exercise,
    type Pattern,
    type ScaleExercise,
    type Stay,
    type Subdivision,
  } from '../lib/music/exercises'
  import { availableRoots, type Range, type RouteId } from '../lib/music/routes'
  import { noteNames, scaleById, SCALES, type ScaleId } from '../lib/music/scales'
  import { href } from '../lib/router.svelte'
  import { store } from '../lib/store.svelte'

  interface Props {
    routineId: string
    /** As saved, which can be in a key that doesn't fit the neck. */
    exercise: Exercise
    onchange: (exercise: Exercise) => void
    adjustHref?: string
    /** Opens from a plain button with this text instead of the page heading. */
    button?: string
  }
  let { routineId, exercise: saved, onchange, adjustHref, button }: Props = $props()

  const RANGES: [Range, string][] = [['oneOctave', '1 octave'], ['twoOctaves', '2 octaves'], ['fullBox', 'Full box']]
  const DIRECTIONS: [Direction, string][] = [['upDown', 'Up and down'], ['up', 'Up only'], ['down', 'Down only']]
  const ORDERS = [1, 2, 3, 4].flatMap(a =>
    [1, 2, 3, 4].flatMap(b =>
      [1, 2, 3, 4].flatMap(c => {
        const d = 10 - a - b - c
        return new Set([a, b, c, d]).size === 4 && d > 0 && d < 5 ? [[a, b, c, d]] : []
      }),
    ),
  )

  /** As played. */
  const exercise = $derived(store.loop(saved).exercise)
  let dialog = $state<HTMLDialogElement>()!
  const writeHref = $derived(
    exercise.kind === 'custom' && store.data.exercises.some(e => e.id === exercise.id)
      ? href({ name: 'write', routineId, exerciseId: exercise.id })
      : undefined,
  )
  const hasRange = $derived(!!button || (store.isBuiltin(routineId) && !readyMade(routineId)?.fixedShape))
  const fixedScale = $derived(!!readyMade(routineId)?.fixedScale)
  const fixedRhythm = $derived(!!readyMade(routineId)?.rhythms)
  const title = $derived(exerciseTitle(exercise))
  const maxFret = $derived(store.data.settings.maxFret)
  const fingerings = $derived(
    exercise.kind === 'scale'
      ? store.data.fingerings.filter(f => f.scale === exercise.scale && f.range === exercise.range)
      : [],
  )
  const fingering = $derived(
    exercise.kind === 'scale' ? fingerings.find(f => f.id === exercise.fingeringId) : undefined,
  )
  const roots = $derived(exercise.kind === 'scale' ? availableRoots(exercise, maxFret, fingering) : [])

  function change(update: Partial<ScaleExercise & { order: number[]; startFret: number }>) {
    onchange(
      saved.kind === 'scale'
        ? changeScale(saved, update, maxFret, store.data.fingerings)
        : ({ ...saved, ...update } as Exercise),
    )
  }
  function chooseRoute(value: string) {
    const own = fingerings.find(f => f.id === value)
    change(own ? { route: own.route, fingeringId: own.id } : { route: value as RouteId, fingeringId: undefined })
  }
  function rename(name: string) {
    if (fingering && name.trim()) store.saveFingering({ ...$state.snapshot(fingering), name: name.trim() })
  }
  function remove() {
    if (fingering && confirm(`Delete “${fingering.name}”? Exercises that use it go back to the standard route.`)) {
      const { id } = fingering
      chooseRoute('standard')
      store.deleteFingering(id)
    }
  }
</script>

{#if exercise.kind === 'custom'}
  {#if !button}
    <div class="heading">
      <h1>{title.title}</h1>
      <p>{title.about}{#if writeHref}&nbsp;<a href={writeHref}>Change it</a>{/if}</p>
    </div>
  {:else if writeHref}
    <a class="button" href={writeHref}>{button}</a>
  {/if}
{:else if button}
  <button onclick={() => dialog.showModal()}>{button}</button>
{:else}
  <div class="heading">
    <h1><button class="menu bare" onclick={() => dialog.showModal()}>{title.title}</button></h1>
    <p>{title.about}</p>
  </div>
{/if}

{#if exercise.kind !== 'custom'}
  <dialog bind:this={dialog} aria-label="Exercise settings">
    <h2>{title.title}</h2>
    <div class="fields">
      {#if exercise.kind === 'scale'}
        {#if !store.isBuiltin(routineId)}
          <label>
            Scale
            <select value={exercise.scale} onchange={e => change({ scale: e.currentTarget.value as ScaleId })}>
              {#each SCALES as { id, label } (id)}
                <option value={id}>{label[0].toUpperCase() + label.slice(1)}</option>
              {/each}
            </select>
          </label>
          <label>
            Root
            <select value={exercise.root} onchange={e => change({ root: Number(e.currentTarget.value) })}>
              {#each Array.from({ length: 12 }, (_, i) => i) as root (root)}
                <option value={root} disabled={!roots.includes(root)}>{noteNames(root, exercise.scale)[0]}</option>
              {/each}
            </select>
          </label>
        {/if}
        {#if hasRange}
          <label>
            Range
            <select value={exercise.range} onchange={e => change({ range: e.currentTarget.value as Range })}>
              {#each RANGES as [id, label] (id)}<option value={id}>{label}</option>{/each}
            </select>
          </label>
          <label>
            Pattern
            <select value={exercise.pattern} onchange={e => change({ pattern: e.currentTarget.value as Pattern })}>
              {#each availablePatterns(exercise.scale, exercise.range) as { id, label } (id)}
                <option value={id}>{label}</option>
              {/each}
            </select>
          </label>
        {/if}
        {#if exercise.range !== 'fullBox'}
          <label>
            Route
            <select value={fingering?.id ?? exercise.route} onchange={e => chooseRoute(e.currentTarget.value)}>
              <option value="standard">Standard</option>
              {#if exercise.range === 'twoOctaves' && scaleById(exercise.scale).intervals.length === 7}
                <option value="threePerString">Three notes per string</option>
              {/if}
              {#each fingerings as { id, name } (id)}<option value={id}>{name}</option>{/each}
            </select>
          </label>
          {#if fingering}
            <div class="saved">
              <input
                aria-label="Name of this fingering"
                maxlength="60"
                value={fingering.name}
                onchange={e => rename(e.currentTarget.value)}
              />
              <button onclick={remove}>Delete</button>
            </div>
          {/if}
          {#if adjustHref}
            <div class="row">
              <span>Notes</span>
              <a class="button menu" href={adjustHref} aria-label="Adjust the notes">Adjust</a>
            </div>
          {/if}
        {/if}
        <label>
          Direction
          <select value={exercise.direction} onchange={e => change({ direction: e.currentTarget.value as Direction })}>
            {#each DIRECTIONS as [id, label] (id)}<option value={id}>{label}</option>{/each}
          </select>
        </label>
      {/if}
      {#if exercise.kind === 'chromatic'}
        <label>
          Finger order
          <select
            value={exercise.order.join('-')}
            onchange={e => change({ order: e.currentTarget.value.split('-').map(Number) })}
          >
            {#each ORDERS as order (order.join('-'))}<option>{order.join('-')}</option>{/each}
          </select>
        </label>
      {/if}
      {#if exercise.kind === 'chromatic' || exercise.kind === 'spider' || exercise.kind === 'zigzag'}
        <label>
          Starting fret
          <select value={exercise.startFret} onchange={e => change({ startFret: Number(e.currentTarget.value) })}>
            {#each Array.from({ length: maxFret - 3 }, (_, i) => i + 1) as fret (fret)}<option value={fret}>{fret}</option>{/each}
          </select>
        </label>
      {/if}
      {#if !fixedRhythm}
        <label>
          Rhythm
          <select
            value={exercise.subdivision}
            onchange={e => change({ subdivision: e.currentTarget.value as Subdivision })}
          >
            {#each Object.entries(RHYTHMS) as [id, { label }] (id)}<option value={id}>{label}</option>{/each}
          </select>
        </label>
      {/if}
      {#if exercise.kind !== 'openStrings'}
        <label>
          Each note
          <select
            value={exercise.stay ?? ''}
            onchange={e => change({ stay: (e.currentTarget.value || undefined) as Stay | undefined })}
          >
            <option value="">Once</option>
            <option value="beat">One beat</option>
            <option value="bar">One bar</option>
          </select>
        </label>
      {/if}
      {#if store.isBuiltin(routineId) && (exercise.kind === 'scale' || fixedRhythm)}
        <p class="dim">
          {#if exercise.kind !== 'scale'}The rhythm is{:else if fixedRhythm}The key and rhythm are{:else}The key is{/if}
          set for the whole routine.
          <a href={href({ name: 'routine', routineId })}>Change {exercise.kind === 'scale' && fixedRhythm ? 'them' : 'it'} there</a>.
        </p>
      {/if}
      {#if exercise.kind === 'scale' && !hasRange}
        <p class="dim">
          For another range or pattern,
          {#if fixedScale}<a href={href({ name: 'choose', routineId })}>choose exercises</a> or
            <a href={href({ name: 'routine', routineId: 'learn-a-scale' })}>use Scales</a>.
          {:else if store.isBuiltin(routineId)}<a href={href({ name: 'choose', routineId })}>choose exercises</a>.
          {:else}<a href={href({ name: 'edit', routineId })}>edit the routine</a>.{/if}
        </p>
      {/if}
    </div>
    <form method="dialog"><button class="primary">Done</button></form>
  </dialog>
{/if}

<style>
  .heading {
    min-width: 0;
  }
  h1 button {
    min-height: 40px;
    padding: 0;
    border-radius: 4px;
    font-weight: inherit;
    letter-spacing: inherit;
  }
  h2 {
    margin-bottom: 12px;
  }
  .fields {
    display: grid;
    gap: 10px;
  }
  label,
  .row {
    display: grid;
    grid-template-columns: 98px 1fr;
    align-items: center;
    gap: 10px;
  }
  select {
    width: 100%;
    min-width: 0;
  }
  .row .menu::after {
    rotate: -90deg;
  }
  .saved {
    display: flex;
    gap: 8px;
  }
  .saved input {
    flex: 1;
    min-width: 0;
  }
  form button {
    margin-top: 18px;
  }
</style>
