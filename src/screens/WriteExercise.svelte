<script module lang="ts">
  import type { TabNote } from '../lib/music/tab'

  // Outlives the screen, so leaving by accident doesn't lose a tab.
  let draft: { key: string; name: string; notes: TabNote[] } | null = null
</script>

<script lang="ts">
  import { onDestroy } from 'svelte'
  import Fretboard from '../components/Fretboard.svelte'
  import Tab from '../components/Tab.svelte'
  import Volume from '../components/Volume.svelte'
  import { newItem } from '../lib/builtins'
  import { buildLoop, TICKS_PER_BAR, type Exercise } from '../lib/music/exercises'
  import { LENGTHS, MAX_NOTES, parseTab } from '../lib/music/tab'
  import { player } from '../lib/player/player.svelte'
  import { go } from '../lib/router.svelte'
  import { store } from '../lib/store.svelte'

  let { routineId, exerciseId }: { routineId: string; exerciseId: string } = $props()

  // App makes a new screen for every exercise.
  // svelte-ignore state_referenced_locally
  const saved = store.data.exercises.find(e => e.id === exerciseId)
  const key = saved?.id ?? 'new'
  const start = draft?.key === key ? draft : { name: saved?.name ?? '', notes: saved ? $state.snapshot(saved.notes) : [] }
  const { maxFret } = store.data.settings

  let name = $state(start.name)
  let notes = $state.raw<TabNote[]>(start.notes)
  let selected = $state(start.notes.length - 1)
  let length = $state(start.notes.at(-1)?.ticks ?? 6)
  let pasted = $state('')
  let message = $state('')
  let paste: HTMLDialogElement
  let editor: HTMLElement

  const exercise = $derived<Exercise>({ kind: 'custom', id: key, name, notes })
  const loop = $derived(buildLoop(exercise, maxFret, []))
  const shown = $derived(player.playing ? player.index : selected)
  const current = $derived(loop.notes[shown]?.rest ? null : loop.notes[shown])
  const note = $derived(notes[selected])
  const sounds = $derived(notes.some(n => !n.rest))
  const bars = $derived(Math.ceil(notes.reduce((sum, n) => sum + n.ticks, 0) / TICKS_PER_BAR))

  $effect(() => {
    draft = { key, name, notes }
  })
  $effect(() => {
    void [shown, notes]
    for (const spot of editor.querySelectorAll('.on, .now')) spot.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  })
  onDestroy(player.stop)

  function insert(...added: TabNote[]) {
    player.stop()
    const room = added.slice(0, MAX_NOTES - notes.length)
    notes = notes.toSpliced(selected + 1, 0, ...room)
    selected += room.length
    message = room.length < added.length ? `An exercise can have ${MAX_NOTES} notes at most.` : ''
  }
  function change(update: Partial<TabNote>) {
    player.stop()
    if (note) notes = notes.with(selected, { ...note, ...update })
  }
  function remove() {
    player.stop()
    notes = notes.toSpliced(selected, 1)
    selected = Math.max(selected - 1, Math.min(0, notes.length - 1))
  }
  function setLength(ticks: number) {
    length = ticks
    change({ ticks })
  }
  function readPasted() {
    const tab = parseTab(pasted)
    if (!tab) {
      message = 'That doesn’t look like a tab for 4 strings in standard tuning (G, D, A, E from top to bottom).'
      return
    }
    paste.close()
    insert(...tab.notes)
    message ||= `Added ${tab.notes.length} notes, all as 8th notes.`
    if (tab.dropped) message += ` Left out ${tab.dropped} that sound together with a lower note.`
    pasted = ''
  }
  function listen() {
    if (player.playing) player.stop()
    else void player.play(loop, { bpm: store.data.settings.bpm, climb: null, loops: 1, countIn: store.data.settings.countIn, onDone: () => {} })
  }

  function leave() {
    if (history.length > 1) history.back()
    else go({ name: 'home' }, { replace: true })
  }
  function save() {
    const id = saved?.id ?? crypto.randomUUID()
    const own = { id, name: name.trim() || 'My exercise', notes }
    store.saveExercise({ ...own, updatedAt: '' })
    const routine = store.routine(routineId)
    if (!saved && routineId === 'warm-up') store.choose(routineId, id, true)
    if (!saved && routine && !store.isBuiltin(routineId)) {
      const item = newItem(crypto.randomUUID(), { kind: 'custom', ...own }, $state.snapshot(store.data.settings))
      store.saveRoutine({ ...routine, items: [...routine.items, item] })
    }
    close()
  }
  function deleteSaved() {
    if (!confirm(`Delete “${saved!.name}”? It also disappears from the warm-up and the routines that use it.`)) return
    store.deleteExercise(saved!.id)
    close()
  }
  async function close() {
    // Let the draft effect run first, or it would bring the draft back.
    await Promise.resolve()
    leave()
    addEventListener('hashchange', () => (draft = null), { once: true })
  }
</script>

<main>
  <nav>
    <button class="link" onclick={leave}>Back</button>
    <Volume />
  </nav>
  <h1>{saved ? 'Change your exercise' : 'Write an exercise'}</h1>
  <label>Name <input bind:value={name} maxlength="60" placeholder="My exercise" /></label>

  <section class="card" bind:this={editor}>
    <div class="head">
      <p>{notes.length ? `${notes.length} notes, ${bars === 1 ? '1 bar' : `${bars} bars`}` : 'Tap the neck to add a note.'}</p>
      <button onclick={() => paste.showModal()}>Paste a tab</button>
    </div>
    <p aria-live="polite">{player.failed ? 'The sound couldn’t start. Tap Listen again.' : message}</p>
    <Tab {notes} index={shown} rhythm onselect={i => (player.stop(), (selected = i))} />
    <div class="tools">
      <select aria-label="Length" value={note?.ticks ?? length} onchange={e => setLength(Number(e.currentTarget.value))}>
        {#each LENGTHS as { ticks, label } (ticks)}<option value={ticks}>{label}</option>{/each}
        {#if note && !LENGTHS.some(l => l.ticks === note.ticks)}<option value={note.ticks}>Other</option>{/if}
      </select>
      <select
        aria-label="Finger"
        value={note?.finger ?? ''}
        disabled={!note || note.rest || note.fret === 0}
        onchange={e => change({ finger: Number(e.currentTarget.value) || undefined })}
      >
        <option value="">Finger: auto</option>
        {#each [1, 2, 3, 4] as finger (finger)}<option value={finger}>Finger {finger}</option>{/each}
      </select>
      <button onclick={() => insert({ string: 0, fret: 0, ticks: note?.ticks ?? length, rest: true })}>Add rest</button>
      <button onclick={remove} disabled={!note}>Delete note</button>
    </div>
    <div class="neck">
      <Fretboard
        shape={loop.shape}
        {current}
        key={null}
        {maxFret}
        bare
        selectable={() => true}
        onselect={(string, fret) => insert({ string, fret, ticks: note?.ticks ?? length })}
      />
    </div>
    <p class="dim">A new note goes after the selected one. Tap a note in the tab to change its length or finger.</p>
  </section>

  <div class="actions">
    <button onclick={listen} disabled={!sounds}>{player.playing ? 'Stop' : 'Listen'}</button>
    <button class="primary" onclick={save} disabled={!sounds}>Save</button>
  </div>
  {#if saved}<button class="delete" onclick={deleteSaved}>Delete exercise</button>{/if}
</main>

<dialog bind:this={paste} aria-label="Paste a tab">
  <h2>Paste a tab</h2>
  <p>Four lines, with G at the top and E at the bottom. A text tab holds no rhythm, so set the note lengths afterwards.</p>
  <textarea
    bind:value={pasted}
    aria-label="Tab"
    rows="6"
    spellcheck="false"
    placeholder={'G|---------5-7-|\nD|-----5-7-----|\nA|-5-7---------|\nE|-------------|'}
  ></textarea>
  <p aria-live="polite">{message}</p>
  <div class="actions">
    <button onclick={() => paste.close()}>Cancel</button>
    <button class="primary" onclick={readPasted}>Add</button>
  </div>
</dialog>

<style>
  main {
    display: grid;
    gap: 14px;
    max-width: 1180px;
    margin: 0 auto;
    padding: 8px 16px calc(20px + env(safe-area-inset-bottom));
  }
  nav,
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  label {
    display: grid;
    gap: 4px;
    max-width: 420px;
  }
  section {
    display: grid;
    gap: 14px;
    min-width: 0;
    padding: 14px 0;
  }
  section > p,
  .head,
  .tools {
    padding: 0 16px;
  }
  .tools {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    max-width: 640px;
  }
  .tools > * {
    min-width: 0;
    padding: 0 12px;
  }
  .neck {
    overflow-x: auto;
    overflow-y: hidden;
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
  .delete {
    justify-self: start;
    margin-top: 12px;
    color: #a3161a;
  }
  textarea {
    display: block;
    width: 100%;
    margin: 12px 0;
    padding: 12px;
    border: 0;
    border-radius: 14px;
    background: var(--soft);
    color: inherit;
    font: 14px/1.4 ui-monospace, monospace;
    white-space: pre;
    overflow-x: auto;
  }
  dialog p {
    margin-top: 8px;
  }
  dialog .actions {
    margin-top: 14px;
  }
  [aria-live]:empty {
    display: none;
  }
  @media (min-width: 700px) {
    .tools {
      grid-template-columns: repeat(4, 1fr);
    }
  }
</style>
