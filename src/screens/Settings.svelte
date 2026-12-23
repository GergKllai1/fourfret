<script lang="ts">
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
    <a class="button back" href={href({ name: 'home' })}>Home</a>
    <Volume />
  </nav>
  <h1>Settings</h1>

  <section class="card">
    <label class="field">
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

  <p class="dim">
    Bass recorded by Andrea Biasior for FreePats. Clean guitar by FreePats. Distorted guitar made from recordings by
    FreePats and <a href="https://zenodo.org/records/14963133">Guitar-TECHS</a> (Pedroza et al.), prepared by
    <a href="https://github.com/hartmamt/riffsmith">Matt Hartman</a> and changed for Fourfret, under
    <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
  </p>
</main>

<style>
  main {
    display: grid;
    gap: 14px;
    max-width: 560px;
    margin: 0 auto;
    padding: 8px 16px calc(32px + env(safe-area-inset-bottom));
  }
  section {
    display: grid;
    gap: 12px;
    padding: 18px;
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
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
</style>
