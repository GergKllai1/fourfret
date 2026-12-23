<script lang="ts">
  import { player } from '../lib/player/player.svelte'
  import { store } from '../lib/store.svelte'

  const settings = $derived(store.data.settings)
  $effect(() => player.setVolumes(settings.noteVolume, settings.clickVolume))
</script>

<button class="round" popovertarget="volume" aria-label="Volume">
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
    <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
  </svg>
</button>

<div id="volume" class="card" popover>
  <label>
    Notes
    <input
      type="range" min="0" max="1" step="0.05" value={settings.noteVolume}
      oninput={e => store.updateSettings({ noteVolume: e.currentTarget.valueAsNumber })}
    />
  </label>
  <label>
    Click
    <input
      type="range" min="0" max="1" step="0.05" value={settings.clickVolume}
      oninput={e => store.updateSettings({ clickVolume: e.currentTarget.valueAsNumber })}
    />
  </label>
</div>

<style>
  .round {
    width: 44px;
    height: 44px;
  }
  [popover] {
    inset: 60px 12px auto auto;
    width: min(320px, calc(100vw - 24px));
    margin: 0;
    padding: 12px 20px;
    border: 0;
    color: var(--ink);
    box-shadow: 0 8px 30px rgb(14 43 38 / 0.35);
  }
  @supports (position-area: bottom) {
    [popover] {
      inset: auto;
      margin-top: 8px;
      position-area: bottom span-left;
    }
  }
  label {
    display: grid;
    grid-template-columns: 50px 1fr;
    align-items: center;
    gap: 12px;
  }
  input {
    width: 100%;
    padding: 0;
    background: none;
    accent-color: var(--accent);
  }
</style>
