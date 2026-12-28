<script lang="ts">
  import { PAGES, type Page } from '../lib/pages'
  import { href } from '../lib/router.svelte'

  /** What a page is for, below its screen, with links to the others. */
  let { page }: { page: Page } = $props()

  const isScale = (p: Page) => p.screen.name === 'scale'
  const aboutScales = $derived(isScale(page) || page.name === 'Scales')
</script>

{#snippet links(pages: Page[])}
  <ul>
    {#each pages.filter(p => p !== page) as other (other.name)}<li><a href={href(other.screen)}>{other.name}</a></li>{/each}
  </ul>
{/snippet}

<footer>
  {#if page.about}
    <h2>{page.about.heading}</h2>
    {#each page.about.text as text (text)}<p>{text}</p>{/each}
  {/if}
  {#if aboutScales}
    <h2>{isScale(page) ? 'Other bass scales' : 'All bass scales'}</h2>
    {@render links(PAGES.filter(isScale))}
    <h2>More to practise</h2>
  {/if}
  {@render links(PAGES.filter(p => !isScale(p)))}
</footer>

<style>
  footer {
    display: grid;
    gap: 12px;
    max-width: 640px;
    margin: 0 auto;
    padding: 40px 16px calc(40px + env(safe-area-inset-bottom));
  }
  p {
    max-width: 65ch;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 0 20px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    text-underline-offset: 4px;
  }
  @media (min-width: 900px) {
    footer {
      max-width: 1248px;
      padding: 56px 40px;
    }
  }
</style>
