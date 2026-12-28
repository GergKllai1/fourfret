<script lang="ts">
  import { formula, noteNames, scaleById, SCALES, stepNames, type ScaleId } from '../lib/music/scales'
  import { href } from '../lib/router.svelte'

  /** What a scale is like, with the rest folded away. */
  let { scale }: { scale: ScaleId } = $props()

  const info = $derived(scaleById(scale))
</script>

<p>{info.sound} {info.compare}</p>
<details>
  <summary>More about the {info.label} scale</summary>
  <dl>
    <dt>Formula</dt>
    <dd>{formula(scale).join(' ')}</dd>
    <dt>Steps</dt>
    <dd>{stepNames(scale).join(', ')}</dd>
    <dt>Use it for</dt>
    <dd>{info.use}</dd>
  </dl>
  <table>
    <caption>Notes in every key</caption>
    <tbody>
      {#each { length: 12 }, key (key)}
        {const names = $derived(noteNames(key, scale))}
        <tr>
          <th scope="row">{names[0]} {info.label}</th>
          <td>{names.join(' ')}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  <p class="others">
    Other scales:
    {#each SCALES.filter(s => s.id !== scale) as { id, label } (id)}
      <a href={href({ name: 'scale', scale: id })}>{label}</a>{' '}
    {/each}
  </p>
</details>

<style>
  details {
    margin: 6px 0 18px;
  }
  summary {
    width: fit-content;
    padding: 10px 0;
    font-weight: 500;
    cursor: pointer;
  }
  dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 6px 16px;
    margin: 4px 0 18px;
  }
  dt,
  th,
  caption {
    font-weight: 600;
    text-align: left;
  }
  dd {
    margin: 0;
  }
  table {
    border-collapse: collapse;
  }
  th,
  td {
    padding: 5px 24px 5px 0;
  }
  th {
    font-weight: 500;
  }
  td {
    word-spacing: 0.35em;
  }
  .others {
    margin-top: 14px;
    line-height: 1.8;
  }
  .others a {
    margin-right: 8px;
    text-underline-offset: 4px;
  }
</style>
