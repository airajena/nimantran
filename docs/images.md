# Pictures

## How they are made

1. **Artwork.** Paintings and textiles that museums have released as CC0, stored in `web/assets/images/source/art/`. Each file name is its number at the Cleveland Museum of Art, for example `clevelandart.org/art/170895`. The full credit of each design is in `web/src/content/designs.ts` and on the page `/artwork`.
2. **Faces.** `plates.py` cleans each work, opens a clear space for the names, and saves a phone version and a card version.
3. **Scenes.** `studio.py` builds the phones, cards, signs, flowers, silk and doors in Blender and photographs the faces in them. It also records where each face landed.
4. **Other colours.** `colours.py` turns the cloth and paper of a finished face to another colour and leaves the gold alone. Only designs that still look like real cloth afterwards are offered in other colours; Phulkari and Dakhan did not, so they are not.
5. **Site files.** `publish.py` saves the WebP files and `web/src/content/faces.json`. The site uses those positions to lay the visitor's names over the pictures as live text. No picture contains lettering.

The weaves (`rough_linen`, `crepe_satin`) are from Poly Haven, CC0. No paid service was used, and no picture came from an image generator.

## What there is

| Pictures | Count | Status |
|---|---|---|
| Hero (wide and phone), set, silk band, doors | 5 | `generated` |
| Five functions and the maker’s table | 6 | `generated` |
| Each design as phone, video, cards and sign | 48 | `generated` |
| Flat faces, phone and card | 24 | Made from CC0 artwork |
| The same faces in 12 other colours | 24 | Recoloured from the faces above by `colours.py` |
| `holding-hands` | 1 | `licensed`, CC0, Wikimedia Commons |
| `mehndi` | 1 | `licensed`, public domain, Wikimedia Commons |

**Before launch:** a design that is for sale must show stills from the real invitation. All 59 generated pictures show samples. The two photographs show people who are not our customers, and the site says so.

There is no Odia or Tamil design yet, because we found no artwork that was both good enough and free to use.

## Making them again

Needs Python with Pillow and NumPy, and Blender 5.2. Run from `web/`. A full set takes about 16 minutes.

```text
python assets/images/pipeline/plates.py assets/images/source/art <faces>
blender -b --factory-startup -P assets/images/pipeline/studio.py -- <faces> assets/images/source/fabric assets/images/source/art <renders> 96 100 hero phone:rani cards:rani
python assets/images/pipeline/publish.py <faces> <renders> assets/images/source/art .
```

`<faces>` and `<renders>` are any two empty folders. Jobs are `function:haldi` and the other four functions, `table`, `hero`, `hero-mobile`, `set`, `band`, `doors`, and `phone:`, `video:`, `cards:` or `sign:` followed by a design. `publish.py` lists only the scenes it finds in `<renders>`, so render the full set before publishing.

## Using your own picture

1. Put the original in `web/assets/images/source/` and a WebP of the same shape in `web/public/images/`.
2. In `web/src/content/images.ts`, change `file`, `width`, `height`, `alt` and `licence`, and set `status` to `"owner"`.
3. Check the page at 390 and 1440 px.
