<script module lang="ts">
  // Remembered until the app is closed.
  let root = $state(7)
</script>

<script lang="ts">
  import Fretboard from '../components/Fretboard.svelte'
  import ScaleSteps from '../components/ScaleSteps.svelte'
  import Tab from '../components/Tab.svelte'
  import Volume from '../components/Volume.svelte'
  import { RANGES, scaleExercise } from '../lib/builtins'
  import { exerciseTitle } from '../lib/music/exercises'
  import { formula, noteNames, scaleById, stepNames, type ScaleId } from '../lib/music/scales'
  import { go, href, open } from '../lib/router.svelte'
  import { store } from '../lib/store.svelte'

  /** Everything about one scale, with its shapes in a key you pick. */
  let { scale }: { scale: ScaleId } = $props()

  const ROUTINE = 'learn-a-scale'
  const KEYS = Array.from({ length: 12 }, (_, i) => i)

  const info = $derived(scaleById(scale))
  const name = $derived(`${noteNames(root, scale)[0]} ${info.label}`)
  const maxFret = $derived(store.data.settings.maxFret)
  const shapes = $derived(
    RANGES.map(([range, heading]) => {
      const { exercise, shape, notes } = store.loop(scaleExercise({ root, scale, range }))
      // The positions of the whole neck share some notes.
      const spots = [...new Map(shape.map(n => [`${n.string}/${n.fret}`, n])).values()]
      return { range, heading, about: exerciseTitle(exercise).about, spots, notes }
    }),
  )

  function play() {
    store.setKey(ROUTINE, { root, scale })
    if (store.routine(ROUTINE)!.items.length) open(ROUTINE, 0)
    else go({ name: 'routine', routineId: ROUTINE })
  }
</script>

<main>
  <nav>
    <a class="button back" href={href({ name: 'routine', routineId: ROUTINE })}>Scales</a>
    <Volume />
  </nav>

  <header>
    <h1>{info.label[0].toUpperCase() + info.label.slice(1)} scale on bass</h1>
    <p>{info.sound} {info.compare}</p>
    <button class="primary big start" onclick={play}>Play {name}</button>
  </header>

  <section class="card">
    <label>
      Key
      <select bind:value={root}>
        {#each KEYS as key (key)}<option value={key}>{noteNames(key, scale)[0]}</option>{/each}
      </select>
    </label>
    <ScaleSteps {root} {scale} />
    <dl>
      <dt>Formula</dt>
      <dd>{formula(scale).join(' ')}</dd>
      <dt>Steps</dt>
      <dd>{stepNames(scale).join(', ')}</dd>
      <dt>Use it for</dt>
      <dd>{info.use}</dd>
    </dl>
  </section>

  {#each shapes as { range, heading, about, spots, notes } (range)}
    <section class={range}>
      <h2>{name}, {heading.toLowerCase()}</h2>
      <p class="dim">{about}</p>
      <div class="view panel">
        <div class="scroll"><div class="neck"><Fretboard shape={spots} key={{ root, scale }} {maxFret} /></div></div>
        <div class="tab"><Tab {notes} index={-1} compact /></div>
      </div>
    </section>
  {/each}

  <section class="keys">
    <h2>Notes of the {info.label} scale in every key</h2>
    <table class="card">
      <tbody>
        {#each KEYS as key (key)}
          {const names = $derived(noteNames(key, scale))}
          <tr>
            <th scope="row">{names[0]} {info.label}</th>
            <td>{names.join(' ')}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>
</main>

<style>
  main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
    max-width: 1248px;
    margin: 0 auto;
    padding: 12px 16px 0;
  }
  header {
    display: grid;
    align-content: start;
    gap: 14px;
  }
  header button {
    gap: 10px;
  }
  section > h2 + p {
    margin: 2px 0 10px;
  }
  .card {
    padding: 16px;
  }
  label {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 18px;
  }
  dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 8px 16px;
    margin: 0;
  }
  dt {
    font-weight: 600;
  }
  dd {
    margin: 0;
  }
  .view {
    overflow: hidden;
    border-radius: var(--card-corner);
    background: var(--card);
  }
  .scroll {
    overflow-x: auto;
    background: var(--board);
  }
  .neck {
    height: 210px;
  }
  .wholeNeck .neck {
    min-width: 960px;
  }
  .tab {
    padding: 10px 16px 6px;
  }
  .keys h2 {
    margin-bottom: 10px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  table.card {
    display: block;
    padding: 6px 16px;
  }
  tbody {
    display: table;
    width: 100%;
  }
  tr + tr :is(th, td) {
    border-top: 1px solid var(--hair);
  }
  th,
  td {
    padding: 10px 12px 10px 0;
    text-align: left;
  }
  th {
    font-weight: 600;
  }
  td {
    word-spacing: 0.35em;
  }
  @media (min-width: 900px) {
    main {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 40px 32px;
      padding: 0 40px;
    }
    nav,
    .twoOctaves,
    .wholeNeck,
    .keys {
      grid-column: 1 / -1;
    }
    main > nav {
      margin-bottom: 0;
    }
    header button {
      justify-self: start;
      margin-top: 8px;
      padding: 0 28px;
    }
    header p {
      max-width: 50ch;
      font-size: var(--title);
    }
    .card {
      padding: 24px;
    }
    table.card {
      padding: 10px 24px;
    }
  }
</style>
