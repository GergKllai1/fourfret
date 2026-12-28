import { render } from 'svelte/server'
import App from './App.svelte'
import { PAGES } from './lib/pages'
import { href } from './lib/router.svelte'

/** Every page as HTML, for the build to write to a file of its own. */
export const pages = () =>
  PAGES.map(({ screen, title, description }) => ({
    path: href(screen),
    title,
    description,
    html: render(App, { props: { still: screen } }).body,
  }))
