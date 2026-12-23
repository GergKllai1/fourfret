<script lang="ts">
  import BpmInput from '../components/BpmInput.svelte'
  import ClimbFields from '../components/ClimbFields.svelte'
  import Volume from '../components/Volume.svelte'
  import { FRET_COUNTS, type Settings } from '../lib/data'
  import { href } from '../lib/router.svelte'
  import { store } from '../lib/store.svelte'

  const settings = $derived(store.data.settings)
  let importMessage = $state('')

  function exportFile() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([store.exportJson()], { type: 'application/json' }))
    link.download = `fourfret-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  async function importFile(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    const ok = store.importJson(await file.text().catch(() => ''))
    importMessage = ok ? 'Imported.' : 'That file isn’t a Fourfret export. Nothing was changed.'
    input.value = ''
  }
</script>

<main>
  <nav>
    <a class="link" href={href({ name: 'home' })}>Home</a>
    <Volume />
  </nav>
  <h1>Settings</h1>

  <section class="card">
    <label>
      Frets on your bass
      <select
        value={settings.maxFret}
        onchange={e => store.updateSettings({ maxFret: Number(e.currentTarget.value) as Settings['maxFret'] })}
      >
        {#each FRET_COUNTS as frets (frets)}<option value={frets}>{frets}</option>{/each}
      </select>
    </label>
  </section>

  <section class="card">
    <h2>Starting tempo</h2>
    <p>
      For new exercises, and wherever you haven’t changed the tempo yourself. To change a whole routine, use its Tempo on
      the home screen.
    </p>
    <label>
      Start at (BPM)
      <BpmInput label="Start at (BPM)" value={settings.bpm} onchange={bpm => store.updateSettings({ bpm })} />
    </label>
    <label>
      Normally
      <select
        value={settings.speedUp ? 'up' : 'keep'}
        onchange={e => store.updateSettings({ speedUp: e.currentTarget.value === 'up' })}
      >
        <option value="keep">Keep tempo</option>
        <option value="up">Speed up</option>
      </select>
    </label>
    <h3>When speeding up</h3>
    <ClimbFields climb={settings.climb} onchange={climb => store.updateSettings({ climb })} />
    <p class="dim">The warm-up starts at 60 BPM at most and keeps its tempo, and Speed always speeds up, until you change that on the
      home screen.</p>
  </section>

  <section class="card">
    <h2>Your routines</h2>
    <p>
      They are saved only in this browser. Export them to keep a copy or move them to another device. On an iPhone, also
      add Fourfret to your home screen: Safari can delete a site’s data after a week without a visit.
    </p>
    <p>Importing adds to your own routines, but replaces your settings and your changes to the ready-made routines.</p>
    <div class="files">
      <button onclick={exportFile}>Export</button>
      <label class="button">
        Import
        <input type="file" accept="application/json,.json" onchange={importFile} />
      </label>
    </div>
    <p aria-live="polite">{importMessage}</p>
  </section>

  <p class="dim">Bass recorded by Andrea Biasior for FreePats.</p>
</main>

<style>
  main {
    display: grid;
    gap: 14px;
    max-width: 560px;
    margin: 0 auto;
    padding: 8px 16px calc(32px + env(safe-area-inset-bottom));
  }
  nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  section {
    display: grid;
    gap: 12px;
    padding: 18px;
  }
  section > label {
    display: grid;
    grid-template-columns: minmax(0, 4fr) minmax(0, 5fr);
    align-items: center;
    gap: 12px;
  }
  .files {
    display: flex;
    gap: 10px;
  }
  input[type='file'] {
    position: absolute;
    width: 1px;
    min-height: 1px;
    height: 1px;
    opacity: 0;
  }
  .files label:focus-within {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  [aria-live]:empty {
    display: none;
  }
</style>
