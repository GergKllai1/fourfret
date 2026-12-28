<script lang="ts">
  import logo from '../assets/logo.svg'
  import { href } from '../lib/router.svelte'
</script>

<a href={href({ name: 'home' })} aria-label="Fourfret, home"><img src={logo} alt="" />Fourfret</a>

<style>
  a {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
    font: 42px/1 Yellowtail, cursive;
    letter-spacing: 0;
    text-decoration: none;
  }
  img {
    height: 48px;
  }
  @media (max-width: 899px) {
    a {
      font-size: 36px;
    }
    img {
      height: 40px;
    }
  }
  /* Room for the buttons beside it. */
  @media (max-width: 379px) {
    a {
      gap: 5px;
      font-size: 27px;
    }
  }
</style>
