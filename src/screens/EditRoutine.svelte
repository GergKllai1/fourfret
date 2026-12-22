<script lang="ts">
  import { tick } from 'svelte'
  import ExerciseSettings from '../components/ExerciseSettings.svelte'
  import ExerciseSummary from '../components/ExerciseSummary.svelte'
  import TempoControls from '../components/TempoControls.svelte'
  import Volume from '../components/Volume.svelte'
  import { newItem, NEW_EXERCISES } from '../lib/builtins'
  import type { Item, Routine } from '../lib/data'
  import { buildLoop, exerciseTitle } from '../lib/music/exercises'
  import { go, href, open } from '../lib/router.svelte'
  import { commonKey } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  let { routineId }: { routineId: string } = $props()

  const KINDS = { scale: 'Scale', chromatic: 'Finger drill', spider: 'Spider', openStrings: 'Open strings', stringCrossing: 'String crossing', custom: '' }
  const routine = $derived(store.routine(routineId)!)
  let opened = $state('')

  const save = (change: Partial<Routine>) => store.saveRoutine({ ...routine, ...change })
  const update = (item: Item, change: Partial<Item>) => store.updateItem(routineId, { ...item, ...change })

  function add(event: Event & { currentTarget: HTMLSelectElement }) {
    const { value } = event.currentTarget
    if (value === 'write') {
      go({ name: 'write', routineId, exerciseId: 'new' })
      return
    }
    const own = $state.snapshot(store.data.exercises).find(e => e.id === value)
    const exercise = own ? { kind: 'custom' as const, id: own.id, name: own.name, notes: own.notes } : NEW_EXERCISES[Number(value)]
    const item = newItem(crypto.randomUUID(), exercise, $state.snapshot(store.data.settings))
    const key = commonKey(routine.items)
    if (item.exercise.kind === 'scale' && key) {
      item.exercise.root = key.root ?? item.exercise.root
      item.exercise.scale = key.scale ?? item.exercise.scale
    }
    event.currentTarget.value = ''
    opened = item.id
    save({ items: [...routine.items, item] })
  }
  // The browser's own toggling would forget which one is open when the list changes.
  function toggle(event: Event, id: string) {
    event.preventDefault()
    opened = opened === id ? '' : id
  }
  function swap(from: number, to: number) {
    const items = [...routine.items]
    ;[items[from], items[to]] = [items[to], items[from]]
    save({ items })
  }
  async function remove() {
    if (!confirm(`Delete “${routine.name}”?`)) return
    const id = routineId
    go({ name: 'home' }, { replace: true })
    await tick()
    store.deleteRoutine(id)
  }
</script>

<main>
  <nav>
    <a class="link" href={href({ name: 'home' })}>Home</a>
    <div>
      <button class="primary" disabled={routine.items.length === 0} onclick={() => open(routineId, 0)}>Play</button>
      <Volume />
    </div>
  </nav>

  <label class="name">
    Routine name
    <input
      value={routine.name}
      maxlength="60"
      onchange={e => {
        save({ name: e.currentTarget.value.trim() || routine.name })
        e.currentTarget.value = routine.name
      }}
    />
  </label>

  {#if routine.items.length === 0}<p>Nothing here yet. Add your first exercise below.</p>{/if}

  <ol>
    {#each routine.items as item, i (item.id)}
      {const exercise = $derived(buildLoop(item.exercise, store.data.settings.maxFret, store.data.fingerings).exercise)}
      {const title = $derived(exerciseTitle(exercise).title)}
      <li class="card">
        <details open={item.id === opened}>
          <summary onclick={event => toggle(event, item.id)}><ExerciseSummary {item} /></summary>
          <div class="fields">
            <ExerciseSettings
              {routineId}
              button="Change the exercise"
              {exercise}
              onchange={exercise => update(item, { exercise })}
            />
            <TempoControls
              bpm={item.bpm}
              climb={item.climb}
              loops={item.loops}
              onbpm={bpm => update(item, { bpm })}
              onclimb={climb => update(item, { climb })}
              onloops={loops => update(item, { loops })}
            />
            <div class="order">
              <button aria-label="Move {title} up" disabled={i === 0} onclick={() => swap(i, i - 1)}>Move up</button>
              <button
                aria-label="Move {title} down"
                disabled={i === routine.items.length - 1}
                onclick={() => swap(i, i + 1)}>Move down</button
              >
              <button
                aria-label="Remove {title}"
                onclick={() => save({ items: routine.items.filter(x => x.id !== item.id) })}>Remove</button
              >
            </div>
            {#if item.exercise.kind === 'chromatic' || item.exercise.kind === 'spider'}
              <p>Stop if anything hurts, and rest.</p>
            {/if}
          </div>
        </details>
      </li>
    {/each}
  </ol>

  <select aria-label="Add exercise" value="" onchange={add}>
    <option value="" disabled>Add exercise…</option>
    {#each NEW_EXERCISES as exercise, i (i)}<option value={i}>{KINDS[exercise.kind]}</option>{/each}
    {#if store.data.exercises.length}
      <optgroup label="Your own">
        {#each store.data.exercises as { id, name } (id)}<option value={id}>{name}</option>{/each}
      </optgroup>
    {/if}
    <option value="write">Write your own…</option>
  </select>
  <button class="delete" onclick={remove}>Delete routine</button>
</main>

<style>
  main {
    display: grid;
    gap: 14px;
    max-width: 640px;
    margin: 0 auto;
    padding: 8px 16px calc(40px + env(safe-area-inset-bottom));
  }
  nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .name {
    display: grid;
    gap: 4px;
  }
  ol {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  summary {
    position: relative;
    display: block;
    padding: 10px 40px 10px 10px;
    border-radius: 22px;
    cursor: pointer;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary::after {
    content: '▾';
    position: absolute;
    top: 50%;
    right: 16px;
    translate: 0 -50%;
  }
  [open] > summary::after {
    rotate: 180deg;
  }
  .fields {
    display: grid;
    gap: 12px;
    padding: 6px 14px 14px;
  }
  .order {
    display: grid;
    grid-template-columns: 1fr 1.2fr 1fr;
    gap: 6px;
  }
  .order button {
    padding: 0 6px;
  }
  nav div {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .delete {
    margin-top: 24px;
    justify-self: start;
    color: #a3161a;
  }
</style>
