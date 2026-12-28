import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build, type Plugin } from 'vite'

const SITE = 'https://gergkllai1.github.io'
const OUT = 'node_modules/.prerender'

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

/** Fills the built index.html once for every page, so each has its own address, title and text without JavaScript. */
export function prerender(): Plugin {
  let dist: string
  let base: string
  return {
    name: 'prerender',
    apply: (config, { command }) => command === 'build' && !config.build?.ssr,
    configResolved(config) {
      dist = config.build.outDir
      base = config.base
    },
    async writeBundle() {
      await build({ logLevel: 'error', build: { ssr: 'src/prerender.ts', outDir: OUT, copyPublicDir: false } })
      const { pages }: typeof import('./src/prerender.ts') = await import(pathToFileURL(join(OUT, 'prerender.js')).href)
      const template = await readFile(join(dist, 'index.html'), 'utf8')

      const all = pages()
      for (const { path, title, description, html } of all) {
        const url = SITE + path
        const parts: [RegExp, string][] = [
          [/(?<=<title>).*?(?=<\/title>)/, escape(title)],
          [/(?<=<meta name="description" content=").*?(?=")/, escape(description)],
          [/(?<=<link rel="canonical" href=").*?(?=")/, url],
          [/(?<=<meta property="og:title" content=").*?(?=")/, escape(title)],
          [/(?<=<meta property="og:description" content=").*?(?=")/, escape(description)],
          [/(?<=<meta property="og:url" content=").*?(?=")/, url],
          [/(?<=<div id="app">)(?=<\/div>)/, html],
        ]
        const page = parts.reduce((text, [place, value]) => {
          if (!place.test(text)) throw new Error(`index.html has no ${place}`)
          return text.replace(place, () => value)
        }, template)
        const folder = join(dist, path.slice(base.length))
        await mkdir(folder, { recursive: true })
        await writeFile(join(folder, 'index.html'), page)
      }
      const urls = all.map(({ path }) => `  <url><loc>${SITE}${path}</loc></url>\n`).join('')
      await writeFile(
        join(dist, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`,
      )
    },
  }
}
