import { mount } from 'svelte'
import App from './App.svelte'
import './app.css'
import { startRouter } from './lib/router.svelte'

startRouter()
const target = document.getElementById('app')!
// The page as built doesn't know what was saved here.
target.replaceChildren()
mount(App, { target })
