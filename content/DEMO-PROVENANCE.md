# Development illustration provenance

These twelve vector illustrations were authored as original SVG geometry for this ColorMyIdol development build. The retained source is `demo-originals/generate-originals.mjs`. No reference photo, stock image, external illustration, traced image, album artwork, logo, or real performer identity was used. The names Nova, Lio, Aria, and Juno designate fictional characters in this demo; the music-themed category labels do not identify actual artists.

This record describes how the assets were made. It is not a permission document from a third party, a representation of legal clearance, or a substitute for launch content review. The fictional figures and all catalog text still require editorial and print-quality review before use in a live catalog. The SVGs are development examples, not evidence that a photo-to-line-art provider was called successfully.

All twelve SVGs and the generator are clean masters. Keep this directory private and outside `public/`. Public thumbnails, social previews, and free PDFs must be prepared from the flattened watermarked derivative by the asset pipeline. Developer demo mode must be clearly identified and excluded from indexing.

The SVG canvas is 800 × 1000 logical units, expressed at 2400 × 3000 pixels. Since these are native vector paths, rasterization at that resolution is not enlargement of a lower-resolution photograph. No claim about the resolution of future model outputs follows from this.

To reproduce these private SVGs:

```sh
node content/demo-originals/generate-originals.mjs
```

The `sourceFile` entries in `demo-catalog.json` are repository-relative private paths. All IDs are stable development identifiers. Dates are demo catalog ordering metadata, not claims of a real public launch. These originals contain no required third-party attribution because no third-party source was incorporated; any later imported asset must retain its own actual attribution requirements.
