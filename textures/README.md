# House model textures

Use **Sky & view → View → Textures** to compare **Set A · Procedural** and **Set B · Diffusion** at the same camera position. The viewer starts with Set A and remembers the last successful selection in this browser. It downloads Set B on first use and reuses it for subsequent switches. A switch restarts live path tracing so the previous samples do not carry over.

## Set B

`src/set-b/` holds the editable PNGs. `set-b/manifest.json` and the adjacent WebP and KTX2 files are the runtime set. Filenames match Set A. Four more images replace the canvases for the neighbouring lawn, moon, fire logs and window light. Labels, reflections and the sun analysis overlay remain dynamic.

The material detail was synthesized offline from generated reference images using patch-based diffusion. The original maps guided colour, layout and transparency so features such as window grids and leaf silhouettes stay aligned. The normal maps were derived from the new colour and height images with the wrapping and strength conventions in `normals.js`. No image generation runs in the browser.

To update a Set B image, replace its PNG and regenerate the matching WebP, KTX2 and any dependent normals. The KTX2 copies use Basis Universal with mipmaps and flipped Y. Colour uses ETC1S at quality 210. Linear data uses UASTC at level 1. WebP copies retain the PNG orientation. GitHub Pages publishes the compressed copies only.

Run `await import('./scripts/test-texture-sets.js')` in the local viewer's developer console to check replacements, shared images, mirrored placement and restoration.

## Set A

- `src/<name>.png` are the editable source images. Repaint one or replace it with a photo texture, keeping the same file name.
- `<name>.webp` are compact copies made from the PNGs (1.4 MB for all of them). The artifact page loads these.
- `<name>.ktx2` are GPU-compressed copies that use about 4x less GPU memory. The artifact host won't serve .ktx2 files, so only the GitHub Pages copy can use them.
- `manifest.json` lists every texture. It records whether each one is colour (sRGB) or data (linear) and where its files are. `manifest.src.json` is the same list without the WebP and KTX2 entries; the build script reads it.

## Loading order

The page tries each of these in turn:

1. The KTX2 file, where the host serves it.
2. Otherwise the WebP.
3. If that fails, the PNG.
4. If nothing loads for Set A, the original painting code. If a required Set B file fails, the viewer keeps the previous set and offers a retry.

On a local checkout, add `?png` to force the PNGs. Add `?texbake` to skip the files, paint everything and disable the switch while baking.

## Swapping a texture

1. Replace `src/<name>.png`. Keep it tileable if the texture repeats (siding, roof, floors, paving), and keep the size a multiple of 4.
2. Rebuild its WebP and KTX2 copies with `model-source/build_textures.sh <project dir> <name>`. Until you do, the page keeps showing the old copies.
3. Normal maps (`*_normal_*.png`) were derived from their colour or bump image. If the new image has different relief, its normal map needs regenerating too.

## Naming

- `*_map`: colour
- `*_bump`: height source, used only to make a normal map
- `*_normal_<strength>[_b<blur>]`: normal map
- `foliage_*`: leaf and bark cards
- `sash_<cols>x<rows><dh|fx>`: window grids
