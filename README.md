# Fourfret

Practise scales and speed exercises on 4-string bass. Fourfret shows where your finger goes on the
fretboard, in time with a metronome that can speed up, and strings exercises together into routines.

You can also write your own exercises, or paste them as a text tab.

It runs entirely in the browser. Everything you make is saved on the device and can be exported to a file.

## Run it

Needs Node 24 or newer.

```sh
npm install
npm run dev      # start the app
npm test         # run the tests
npm run check    # check types
npm run build    # build into dist/
```

## Deploy

Every push to `main` is tested, built and published to GitHub Pages. In the repository settings,
**Pages → Source** has to be set to **GitHub Actions** once.

The site's address includes the repository name. If that changes, or a custom domain is added,
update `base`, `start_url` and `scope` in `vite.config.ts`.
