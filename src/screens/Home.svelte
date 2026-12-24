<script lang="ts">
  import logo from '../assets/logo.svg'
  import Volume from '../components/Volume.svelte'
  import { href, open, type Screen } from '../lib/router.svelte'
  import { lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  const APPS: { screen: Screen; name: string; about: string; picture: typeof neck }[] = [
    { screen: { name: 'practice' }, name: 'Practice', about: 'Warm-up, scales, speed and your own', picture: dots },
    { screen: { name: 'metronome' }, name: 'Metronome', about: 'Steady or speeding up', picture: metronome },
    { screen: { name: 'find' }, name: 'Find the note', about: 'Learn the whole fretboard', picture: question },
    { screen: { name: 'ear' }, name: 'Guess the chords', about: 'By ear, with your bass', picture: wave },
  ]

  const last = $derived(store.lastRoutine)
  const seconds = $derived(last?.items.map(store.seconds) ?? [])
</script>

{#snippet neck()}
  {#each [30, 60, 90, 120] as x (x)}<path class="fret" d="M{x} 0V88" />{/each}
  {#each [18, 35, 52, 69] as y, i (y)}<path class="string" d="M0 {y}H150" stroke-width={1.5 + i * 0.8} />{/each}
{/snippet}

{#snippet dots()}
  {@render neck()}
  <circle class="red" cx="45" cy="69" r="8" />
  <circle class="cream" cx="75" cy="69" r="8" />
  <circle class="cream" cx="45" cy="52" r="8" />
  <circle class="cream" cx="105" cy="52" r="8" />
  <circle class="red" cx="75" cy="35" r="8" />
{/snippet}

{#snippet metronome()}
  <path class="cream" d="M57 78 68 10h14l11 68Z" />
  <path class="arm" d="M75 68 102 18" />
  <circle class="amber" cx="94" cy="33" r="8" />
{/snippet}

{#snippet question()}
  {@render neck()}
  <circle class="amber" cx="105" cy="35" r="10" />
  <text x="105" y="35" font-size="14">?</text>
{/snippet}

{#snippet wave()}
  {#each [10, 22, 40, 58, 34, 50, 66, 44, 24, 38, 20, 10] as height, i (i)}
    <rect class={i > 3 && i < 8 ? 'amber' : 'cream'} x={13 + i * 10.6} y={44 - height / 2} width="6" {height} rx="3" />
  {/each}
{/snippet}

<main>
  <header class="bar">
    <h1><a href={href({ name: 'home' })}><img src={logo} alt="" />Fourfret</a></h1>
    <div>
      <a class="button round small" aria-label="Settings" title="Settings" href={href({ name: 'settings' })}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="8" pathLength="16" stroke-dasharray="1" />
        </svg>
      </a>
      <Volume />
    </div>
  </header>

  <section class="intro">
    <h2>Free bass practice in your browser</h2>
    <p>Warm up, learn your scales and the fretboard, and train your ear.</p>
  </section>

  <nav class="apps" aria-label="Apps">
    {#each APPS as app (app.name)}
      <a class="card" href={href(app.screen)}>
        <svg viewBox="0 0 150 88" aria-hidden="true">{@render app.picture()}</svg>
        <strong>{app.name}</strong>
        <span>{app.about}</span>
      </a>
    {/each}
  </nav>

  {#if last}
    <div class="dock">
      <button class="primary big" onclick={() => open(last.id, 0)}>
        {last.id === store.data.lastRoutine ? 'Go on with' : 'Start with'}
        {last.name}
        {#if !seconds.includes(null)}<small>{lengthText(seconds)}</small>{/if}
      </button>
    </div>
  {/if}

  <footer>
    <p>There is no account, and what you make stays on your device.</p>
    <p>
      I’m a beginner bassist who wanted a practice tool for myself.
      <a href="https://github.com/GergKllai1/fourfret">See the code on GitHub</a>
    </p>
  </footer>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    max-width: 1100px;
    margin: 0 auto;
    padding: 12px 16px 0;
  }
  header div {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  h1 a {
    display: flex;
    align-items: center;
    gap: 8px;
    font: 42px/1 Yellowtail, cursive;
    letter-spacing: 0;
    text-decoration: none;
  }
  h1 img {
    height: 48px;
  }
  .intro {
    display: grid;
    gap: 8px;
    max-width: 640px;
    margin-top: 12px;
  }
  .intro h2 {
    font-size: 33px;
    line-height: 1.02;
    letter-spacing: -0.025em;
    text-wrap: balance;
  }
  .apps {
    display: flex;
    flex-wrap: wrap;
    align-items: stretch;
    justify-content: center;
    gap: 10px;
    margin-top: 18px;
  }
  .apps a {
    display: flex;
    flex-direction: column;
    width: calc(50% - 5px);
    padding: 14px;
    line-height: 1.3;
    text-decoration: none;
  }
  .apps svg {
    width: 100%;
    height: 88px;
    margin-bottom: 10px;
    border-radius: 12px;
    background: var(--board);
  }
  .apps strong {
    font-size: 18px;
  }
  .apps span {
    margin-top: 3px;
    font-size: 14px;
  }
  .fret {
    stroke: var(--fret);
    stroke-width: 2;
  }
  .string {
    stroke: var(--string);
  }
  .arm {
    stroke: var(--accent);
    stroke-width: 4;
  }
  .cream {
    fill: var(--dot);
  }
  .amber {
    fill: var(--action);
  }
  .red {
    fill: var(--accent);
  }
  .dock {
    padding-top: 16px;
  }
  button {
    flex-wrap: wrap;
    column-gap: 8px;
    overflow-wrap: anywhere;
  }
  button small {
    font-size: 14px;
    font-weight: 500;
  }
  footer {
    display: grid;
    gap: 8px;
    max-width: 640px;
    padding: 4px 0 calc(32px + env(safe-area-inset-bottom));
    color: var(--dim);
  }
  @media (max-width: 899px) {
    h1 a {
      font-size: 36px;
    }
    h1 img {
      height: 40px;
    }
    .intro h2 {
      font-size: 28px;
    }
    .apps strong {
      font-size: 17px;
    }
  }
  @media (min-width: 900px) {
    main {
      padding: 24px 40px 0;
    }
    .apps {
      flex-wrap: nowrap;
      margin-top: 24px;
    }
    .apps a {
      flex: 1;
    }
    .dock {
      position: static;
      width: 100%;
      max-width: 420px;
      margin-top: 0;
      padding: 24px 0;
    }
    .dock::before {
      display: none;
    }
  }
</style>
