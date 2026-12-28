import { render } from 'svelte/server'
import App from './App.svelte'
import { PAGES } from './lib/pages'
import { href } from './lib/router.svelte'
import { store } from './lib/store.svelte'

/** Every page as HTML, for the build to write to a file of its own. */
export const pages = () =>
  PAGES.map(({ screen, title, description }) => {
    store.setKey('learn-a-scale', { scale: screen.name === 'scale' ? screen.scale : 'major' })
    // It can't save anything here.
    store.dismissNotice()
    return { path: href(screen), title, description, html: render(App, { props: { still: screen } }).body }
  })
