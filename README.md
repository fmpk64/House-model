# House model

A browser 3D model of the house, built with three.js. Open `index.html` through any
static web server; there is no build step.

- `index.html` and `*.js`: the model, copied from the Claude artifact where it is edited.
- `shell.bin`, `shell.json`: walls, trim, roof, stairs and doors at as-built sizes, loaded by
  `model/shell.js`. `merge.js` joins still pieces to keep draw calls low.
- `weather.json`: live weather the page reads. `.github/workflows/deploy.yml` refreshes it
  from the National Weather Service at 4:47 AM and 3:47 PM New York time
  (`scripts/weather_update.py`), then republishes the site.
- Every push to `main` republishes the site on GitHub Pages.
- `spaces/`: two more demo spaces, a hi-fi shop and an office lobby. `spaces/src/` holds the Blender
  (Python) scripts that model them, bake their light and export the web files; see the notes at the
  top of `bake.py`. `spaces/viewer.js` is the shared viewer. The shop opens onto a made-up mall (`mall.py`,
  `props_mall.py`); its sign fonts in `src/fonts/` are under the SIL Open Font License.
