<script lang="ts">
  import Logo from '../components/Logo.svelte'
  import Volume from '../components/Volume.svelte'
  import { FRET_COUNTS, type Settings } from '../lib/data'
  import { store } from '../lib/store.svelte'

  const settings = $derived(store.data.settings)
</script>

<main>
  <nav>
    <Logo />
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
    padding: 12px 16px calc(32px + env(safe-area-inset-bottom));
  }
  @media (min-width: 900px) {
    main {
      padding-top: 0;
    }
  }
  section {
    display: grid;
    gap: 12px;
    padding: 18px;
  }
</style>
