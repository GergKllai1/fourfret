# Fourfret

Free practice for 4-string bass, in six parts:

- **Warm-up**, **Scales** and **Speed**: exercises with the notes on the fretboard and in a tab,
  in time with a metronome that can speed up.
- **Metronome**: just the click, steady or speeding up.
- **Find the note**: tap every place a note is on the neck.
- **Guess the chords**: listen to a guitar loop and find its key and chords with your own bass.

**[Open Fourfret](https://gergkllai1.github.io/fourfret/)**

I'm a beginner bassist who just wanted a practice tool for myself. If it helps you too, great. If you like
what you see and want something added or changed,
[open an issue](https://github.com/GergKllai1/fourfret/issues) or a pull request.

It runs entirely in the browser. Your settings are saved on the device.

## Run it

Needs Node 24 or newer.

```sh
npm install
npm run dev      # start the app
npm test         # run the tests
npm run check    # check types
npm run build    # build into dist/
```

The build also writes every page in `src/lib/pages.ts` to its own HTML file, with its own title and
description, and lists them in `sitemap.xml`.

## Deploy

Every push to `main` is tested, built and published to GitHub Pages. In the repository settings,
**Pages → Source** has to be set to **GitHub Actions** once.

The site's address includes the repository name. If that changes, or a custom domain is added,
update `base`, `start_url` and `scope` in `vite.config.ts`, and the full addresses in `prerender.ts` and `index.html`.

## Licence

The code is under the [MIT licence](LICENSE). The bass was recorded by Andrea Biasior for FreePats, and the
clean guitar is by FreePats; both are in the public domain (CC0).

The distorted guitar is not under the MIT licence. It is made from recordings by FreePats and
[Guitar-TECHS](https://zenodo.org/records/14963133) (Pedroza et al.), prepared by
[Matt Hartman](https://github.com/hartmamt/riffsmith) and changed for Fourfret, under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
