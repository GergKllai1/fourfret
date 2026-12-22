<script lang="ts">
  import Fretboard from '../components/Fretboard.svelte'
  import Tab from '../components/Tab.svelte'
  import Volume from '../components/Volume.svelte'
  import { moveNote, shiftBefore, toFingering } from '../lib/music/adjust'
  import { exerciseTitle, placeScale, type ScaleExercise } from '../lib/music/exercises'
  import { isInScale, STRING_NAMES } from '../lib/music/scales'
  import { go, href } from '../lib/router.svelte'
  import { store } from '../lib/store.svelte'

  let { routineId, item: index }: { routineId: string; item: number } = $props()

  const item = $derived(store.routine(routineId)!.items[index])
  const { maxFret } = store.data.settings

  const place = (exercise: ScaleExercise) => placeScale(exercise, maxFret, store.data.fingerings)
  // App only opens this screen for scales.
  // svelte-ignore state_referenced_locally
  const start = place(item.exercise as ScaleExercise)
  const { exercise } = start
  const saved = store.data.fingerings.find(f => f.id === exercise.fingeringId)
  const title = exerciseTitle({ ...exercise, pattern: 'straight', direction: 'up' }).title

  let placed = $state.raw(start.placed)
  let notes = $state.raw(start.placed.notes)
  let selected = $state(0)
  let name = $state(saved?.name ?? `My ${title}`)
  let neck: HTMLDivElement

  const note = $derived(notes[selected])
  const shift = $derived(shiftBefore(notes, selected))

  $effect(() => {
    void selected
    neck.querySelector('.now')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  })

  function move(string: number, fret: number) {
    notes = moveNote(notes, selected, { string, fret }, exercise) ?? notes
  }
  function reset() {
    placed = place({ ...exercise, fingeringId: undefined }).placed
    notes = placed.notes
    selected = 0
  }
  function save() {
    const fingering = toFingering(notes, placed, exercise, name.trim() || `My ${title}`, saved?.id)
    store.saveFingering(fingering)
    const target = store.isBuiltin(routineId) ? store.copyRoutine(routineId) : store.routine(routineId)!
    const changed = { ...target.items[index], exercise: { ...exercise, fingeringId: fingering.id } }
    store.updateItem(target.id, changed)
    go({ name: 'play', routineId: target.id, item: index }, { replace: true })
  }
</script>

<main>
  <nav>
    <a class="link" href={href({ name: 'play', routineId, item: index })}>Back</a>
    <Volume />
  </nav>
  <h1>Adjust {title}</h1>
  <p class="dim">Tap a note in the tab, then tap where you want it. Only notes in the scale can be chosen.</p>

  <section class="card">
    <Tab {notes} index={selected} onselect={i => (selected = i)} />
    <div class="neck" bind:this={neck}>
      <Fretboard
        shape={notes}
        current={note}
        root={exercise.root}
        {maxFret}
        selectable={(string, fret) => isInScale(exercise.root, exercise.scale, string, fret)}
        onselect={move}
      />
    </div>
    <p aria-live="polite">
      Note {selected + 1}: {STRING_NAMES[note.string]} string, {note.fret === 0 ? 'open' : `fret ${note.fret}`}.
      {#if shift}<strong>Big shift: {shift} frets from the note before.</strong>{/if}
    </p>
  </section>

  <label>Name <input bind:value={name} maxlength="60" /></label>
  <div class="actions">
    <button onclick={reset}>Reset</button>
    <button class="primary" onclick={save}>Save as mine</button>
  </div>
</main>

<style>
  main {
    display: grid;
    gap: 14px;
    max-width: 1180px;
    margin: 0 auto;
    padding: 8px 16px calc(20px + env(safe-area-inset-bottom));
  }
  nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  section {
    display: grid;
    gap: 16px;
    min-width: 0;
    padding: 16px 0;
  }
  section p {
    min-height: 48px;
    padding: 0 16px;
  }
  .neck {
    overflow-x: auto;
    overflow-y: hidden;
  }
  strong {
    display: block;
    color: var(--accent);
  }
  label {
    display: grid;
    gap: 4px;
    max-width: 420px;
  }
  .actions {
    display: flex;
    gap: 12px;
    max-width: 420px;
  }
  .actions button {
    flex: 1;
    min-height: 52px;
  }
  .actions .primary {
    flex: 1.6;
  }
</style>
