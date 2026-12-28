<script lang="ts">
  import type { Snippet } from 'svelte'
  import logo from '../assets/logo.svg'
  import Volume from '../components/Volume.svelte'
  import { href, type Screen } from '../lib/router.svelte'

  const APPS: { screen: Screen; name: string; about: string; picture: Snippet }[] = [
    { screen: { name: 'routine', routineId: 'warm-up' }, name: 'Warm-up', about: 'Wake up your fingers', picture: drill },
    { screen: { name: 'routine', routineId: 'learn-a-scale' }, name: 'Scales', about: 'Any scale in any key', picture: scale },
    { screen: { name: 'routine', routineId: 'speed' }, name: 'Speed', about: 'Play faster, step by step', picture: climb },
    { screen: { name: 'metronome' }, name: 'Metronome', about: 'Steady or speeding up', picture: metronome },
    { screen: { name: 'find' }, name: 'Find the note', about: 'Learn the whole fretboard', picture: question },
    { screen: { name: 'ear' }, name: 'Guess the chords', about: 'By ear, with your bass', picture: chart },
  ]

  // G major on the picture of Scales.
  const NOTES = [
    { name: 'E', x: 38, y: 75 },
    { name: 'F♯', x: 174, y: 75 },
    { name: 'G', x: 242, y: 75, root: true },
    { name: 'B', x: 38, y: 125 },
    { name: 'C', x: 106, y: 125 },
    { name: 'D', x: 242, y: 125 },
    { name: 'G', x: 106, y: 175, root: true },
    { name: 'A', x: 242, y: 175 },
  ]
</script>

{#snippet strings(first: number, step: number)}
  {#each { length: 9 }, i (i)}<path class="fret" d="M{first + (i - 3) * step} 0V200" />{/each}
  {#each [25, 75, 125, 175] as y, i (y)}<path class="line" d="M-200 {y}H500" stroke-width={2.5 + i * 1.5} />{/each}
{/snippet}

{#snippet drill()}
  {@render strings(4, 68)}
  {#each [1, 2, 3, 4] as finger, i (finger)}
    {const [x, y] = [38 + i * 68, 175 - i * 50]}
    <circle class={{ red: finger === 1 }} cx={x} cy={y} r="22" />
    <text class={{ 'on-red': finger === 1 }} {x} {y}>{finger}</text>
  {/each}
{/snippet}

{#snippet climb()}
  {#each [60, 80, 100, 120] as bpm, i (bpm)}
    {const [x, top] = [17 + i * 64, 130 - i * 30]}
    <path class={{ red: i === 3 }} d="M{x} {top}h54V180h-54Z" />
    <text class={{ 'on-red': i === 3 }} x={x + 27} y={top + 24}>{bpm}</text>
  {/each}
{/snippet}

{#snippet scale()}
  {@render strings(4, 68)}
  {#each NOTES as { name, x, y, root } (`${x}-${y}`)}
    <circle class={{ red: root }} cx={x} cy={y} r="22" />
    <text class={{ 'on-red': root }} {x} {y}>{name}</text>
  {/each}
{/snippet}

{#snippet metronome()}
  <g transform="translate(48 -6) scale(0.66)">
    <path d="M96 24h88l48 296H48Z" />
    <path class="inside" d="M112 44h56l26 178H86Z" />
    {#each { length: 6 }, i (i)}<path class="fret" d="M124 {70 + i * 24}h32" />{/each}
    <path class="line" d="M140 256 206 22" stroke-width="7" />
    <path class="red" d="m170 82 40 11-13 46-40-11Z" />
    <circle class="inside" cx="140" cy="256" r="11" />
  </g>
{/snippet}

{#snippet question()}
  {@render strings(30, 110)}
  <circle class="inlay" cx="85" cy="100" r="9" />
  <circle class="red" cx="195" cy="75" r="36" />
  <text class="on-red sign" x="195" y="75">?</text>
{/snippet}

{#snippet chart()}
  <path class="grid" d="M20 25h240v150H20ZM20 100h240M100 25v150M180 25v150" />
  {#each ['G', '?', 'C', 'G', '?', 'D'] as chord, i (i)}
    {const [x, y] = [60 + (i % 3) * 80, 62.5 + Math.floor(i / 3) * 75]}
    {#if chord === '?'}<circle class="red" cx={x} cy={y} r="27" />{/if}
    <text class={['sign light', { 'on-red': chord === '?' }]} {x} {y}>{chord}</text>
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

  <p class="intro">Free bass practice, with no account.<br />Your settings stay on your device.</p>

  <nav class="apps" aria-label="Apps">
    {#each APPS as app (app.name)}
      <a class="card" href={href(app.screen)}>
        <svg viewBox="0 0 280 200" aria-hidden="true">{@render app.picture()}</svg>
        <strong>{app.name}</strong>
        <span>{app.about}</span>
      </a>
    {/each}
  </nav>

  <footer>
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
    font-size: var(--large);
    font-weight: 500;
    line-height: 1.18;
    letter-spacing: -0.01em;
  }
  .apps {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: stretch;
    gap: 16px;
  }
  .apps a {
    display: flex;
    flex-direction: column;
    padding: 14px 14px 16px;
    font-size: var(--small);
    line-height: 1.3;
    text-decoration: none;
  }
  .apps a:hover strong {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .apps strong {
    margin: 12px 0 2px;
    font-size: var(--title);
    line-height: 1.2;
  }
  .apps svg {
    width: 100%;
    height: 124px;
    border-radius: var(--corner);
    background: var(--board);
    fill: var(--dot);
    font-size: 22px;
  }
  .apps text {
    fill: var(--board);
  }
  .line {
    stroke: var(--string);
  }
  .fret {
    stroke: var(--fret);
    stroke-width: 4;
    opacity: 0.6;
  }
  .inlay {
    fill: var(--fret);
  }
  .grid {
    fill: none;
    stroke: var(--dot);
    stroke-width: 5;
  }
  .inside {
    fill: var(--board);
  }
  .red {
    fill: var(--accent);
  }
  .sign {
    font-size: 40px;
  }
  .apps .light {
    fill: var(--dot);
  }
  .apps .on-red {
    fill: var(--on-accent);
  }
  footer {
    padding: 16px 0 calc(24px + env(safe-area-inset-bottom));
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
      font-size: var(--title);
    }
    .apps {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .apps svg {
      height: 84px;
    }
  }
  @media (min-width: 900px) {
    main {
      display: grid;
      grid-template-rows: auto auto auto 1fr;
      gap: 34px;
      min-height: 100dvh;
      padding: 20px 40px 0;
    }
    footer {
      align-self: end;
    }
  }
</style>
