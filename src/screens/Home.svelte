<script lang="ts">
  import type { Snippet } from 'svelte'
  import logo from '../assets/logo.svg'
  import Volume from '../components/Volume.svelte'
  import { href, open, type Screen } from '../lib/router.svelte'
  import { lengthText } from '../lib/routines'
  import { store } from '../lib/store.svelte'

  const APPS: { screen: Screen; name: string; about: string; picture: Snippet }[] = [
    { screen: { name: 'practice' }, name: 'Practice', about: 'Warm-up, scales, speed and your own', picture: scale },
    { screen: { name: 'metronome' }, name: 'Metronome', about: 'Steady or speeding up', picture: metronome },
    { screen: { name: 'find' }, name: 'Find the note', about: 'Learn the whole fretboard', picture: question },
    { screen: { name: 'ear' }, name: 'Guess the chords', about: 'By ear, with your bass', picture: chart },
  ]

  // G major on the picture of Practice.
  const NOTES = [
    { name: 'E', x: 38, y: 130 },
    { name: 'F♯', x: 174, y: 130 },
    { name: 'G', x: 242, y: 130, root: true },
    { name: 'B', x: 38, y: 196 },
    { name: 'C', x: 106, y: 196 },
    { name: 'D', x: 242, y: 196 },
    { name: 'G', x: 106, y: 262, root: true },
    { name: 'A', x: 242, y: 262 },
  ]

  const last = $derived(store.lastRoutine)
  const seconds = $derived(last?.items.map(store.seconds) ?? [])
</script>

{#snippet strings(frets: number[])}
  {#each frets as x (x)}<path class="fret" d="M{x} 30V340" />{/each}
  {#each [64, 130, 196, 262] as y, i (y)}<path class="line" d="M-200 {y}H500" stroke-width={2.5 + i * 1.5} />{/each}
{/snippet}

{#snippet scale()}
  {@render strings([4, 72, 140, 208, 276])}
  {#each NOTES as { name, x, y, root } (`${x}-${y}`)}
    <circle class={{ red: root }} cx={x} cy={y} r="25" />
    <text class="on-dot" {x} {y}>{name}</text>
  {/each}
{/snippet}

{#snippet metronome()}
  <path d="M96 24h88l48 296H48Z" />
  <path class="cream" d="M112 44h56l26 178H86Z" />
  {#each { length: 6 }, i (i)}<path class="fret" d="M124 {70 + i * 24}h32" />{/each}
  <path class="line" d="M140 256 206 22" stroke-width="7" />
  <path class="red" d="m170 82 40 11-13 46-40-11Z" />
  <circle class="cream" cx="140" cy="256" r="11" />
{/snippet}

{#snippet question()}
  {@render strings([30, 140, 250])}
  <circle class="inlay" cx="85" cy="163" r="10" />
  <circle class="red" cx="195" cy="130" r="42" />
  <text class="on-dot sign" x="195" y="130">?</text>
{/snippet}

{#snippet chart()}
  <path class="grid" d="M36 64h208v204H36ZM36 132h208M36 200h208M140 64v204" />
  {#each ['G', '?', 'C', 'G', '?', 'G'] as chord, i (i)}
    <text class={['sign', { unknown: chord === '?' }]} x={88 + (i % 2) * 104} y={98 + Math.floor(i / 2) * 68}>{chord}</text>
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

  <p class="intro">I’m a beginner bassist who wanted a practice tool for myself.</p>

  <nav class="apps" aria-label="Apps">
    {#each APPS as app (app.name)}
      <a class="card" href={href(app.screen)}>
        <span class="label"><strong>{app.name}</strong> {app.about}</span>
        <svg viewBox="0 0 280 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{@render app.picture()}</svg>
      </a>
    {/each}
  </nav>

  {#if last}
    <div class="dock">
      <button class="primary big start" onclick={() => open(last.id, 0)}>
        {last.id === store.data.lastRoutine ? 'Go on with' : 'Start with'}
        {last.name}
        {#if !seconds.includes(null)}<small>{lengthText(seconds)}</small>{/if}
      </button>
    </div>
  {/if}

  <footer>
    <p>Free bass practice, with no account. What you make stays on your device.</p>
    <a href="https://github.com/GergKllai1/fourfret">See the code on GitHub</a>
  </footer>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    max-width: 1248px;
    margin: 0 auto;
    padding: 12px 16px 0;
  }
  header div {
    display: flex;
    align-items: center;
    gap: 10px;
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
    max-width: 17em;
    font-size: 30px;
    font-weight: 500;
    line-height: 1.18;
    letter-spacing: -0.01em;
    text-wrap: balance;
  }
  .apps {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
  }
  .apps a {
    display: flex;
    flex-direction: column;
    /* As tall as the drawing needs at this width, so its sides aren't cut off. */
    height: min(410px, 26.8vw + 64px);
    overflow: hidden;
    text-decoration: none;
  }
  .apps a:hover strong {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .label {
    flex: none;
    min-height: 98px;
    padding: 18px 18px 0;
    line-height: 1.3;
    text-wrap: balance;
  }
  .label strong {
    display: block;
    margin-bottom: 3px;
    font-size: 26px;
    line-height: 1.1;
    letter-spacing: -0.01em;
  }
  .apps svg {
    flex: 1;
    width: 100%;
    min-height: 0;
    fill: var(--ink);
    font-size: 23px;
  }
  .line {
    stroke: var(--ink);
  }
  .fret {
    stroke: var(--line);
    stroke-width: 4;
  }
  .inlay {
    fill: var(--line);
  }
  .grid {
    fill: none;
    stroke: var(--ink);
    stroke-width: 5;
  }
  .cream {
    fill: var(--card);
  }
  .red,
  .unknown {
    fill: var(--accent);
  }
  .on-dot {
    fill: var(--on-accent);
  }
  .sign {
    font-size: 40px;
  }
  button {
    flex-wrap: wrap;
    column-gap: 10px;
    padding: 6px 24px;
    overflow-wrap: anywhere;
  }
  button small {
    font-size: 16px;
    font-weight: 500;
  }
  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 28px;
    padding: 4px 0 calc(24px + env(safe-area-inset-bottom));
  }
  @media (max-width: 899px) {
    h1 a {
      font-size: 36px;
    }
    h1 img {
      height: 40px;
    }
    .intro {
      margin: 22px 0 18px;
      font-size: 23px;
    }
    .apps {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .apps a {
      height: max(410px, 56vw);
    }
  }
  @media (min-width: 900px) and (max-width: 1099px) {
    .label strong {
      font-size: 19px;
    }
  }
  @media (max-width: 599px) {
    .apps a {
      height: max(246px, 53.6vw + 36px);
    }
    .label {
      min-height: 78px;
      padding: 12px 11px 0;
      font-size: 16px;
      line-height: 1.2;
    }
    .label strong {
      font-size: 19px;
    }
  }
  @media (min-width: 900px) {
    main {
      display: grid;
      grid-template: auto auto auto 1fr / 1fr auto;
      gap: 34px 32px;
      min-height: 100dvh;
      padding: 20px 40px 0;
    }
    header,
    .apps,
    footer {
      grid-column: 1 / -1;
    }
    .apps {
      grid-row: 3;
    }
    .dock {
      position: static;
      grid-area: 2 / 2;
      align-self: center;
      max-width: 420px;
      margin: 0;
      padding: 0;
    }
    .dock::before {
      display: none;
    }
    footer {
      align-self: end;
    }
  }
</style>
