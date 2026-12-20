# House model textures

Every material texture in the model lives here. They used to be painted in code each time the page opened.

- `src/<name>.png` are the editable source images. Repaint one or replace it with a photo texture, keeping the same file name.
- `<name>.webp` are compact copies made from the PNGs (1.4 MB for all of them). The artifact page loads these.
- `<name>.ktx2` are GPU-compressed copies that use about 4x less GPU memory. The artifact host won't serve .ktx2 files, so only the GitHub Pages copy can use them.
- `manifest.json` lists every texture. It records whether each one is colour (sRGB) or data (linear) and where its files are. `manifest.src.json` is the same list without the WebP and KTX2 entries; the build script reads it.

## Loading order

The page tries each of these in turn:

1. The KTX2 file, where the host serves it.
2. Otherwise the WebP.
3. If that fails, the PNG.
4. If nothing loads, the original painting code.

Add `?png` to the page URL to force the PNGs. Add `?texbake` to skip the files and paint everything.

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
