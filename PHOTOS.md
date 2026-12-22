# Pictures in this starter

The painted figures and every picture of food, the kitchen and the room are
**AI illustrations** made for the fictional Kylix (GPT Image 2.6, through
Higgsfield). None is a photograph of a real restaurant's food. While the site
runs as a demo or a preview, its footer says so. A live site says so in one quiet
footer line for as long as it still shows one of them; the line goes away by itself
once you have replaced them all.

**Replace them with photographs of your own food and room before you open.**
A menu picture tells a customer what they will get, so it has to be yours.

- **Menu pictures:** add your own to each item in the dashboard's Menu
  section. (In the demo they are files in `public/photos/`, attached to the
  items by `src/demo/photos.json`.)
- **The noon picture, the pot and the room:** replace them in the Website Editor.
- **The frieze:** the figures are files (`fig-*.png`, sizes in `src/figures.json`).
  Keep them, or have your own people drawn in the same manner.
- **The link preview:** `public/photos/share.jpg`, 1200 × 630.

| Picture | What it shows | Where it appears |
|---|---|---|
| `fig-cook`, `fig-boy`, `fig-octopus`, `fig-fish`, `fig-bread`, `fig-oven`, `fig-goat`, `fig-oil` | The figures of the frieze, with a dish each | The first screen; dish windows without a photograph |
| `fig-scribe`, `fig-dough`, `fig-parcel`, `fig-rider`, `fig-diner` | The figures that act out an order | Tracking; the footer |
| `fig-*-red.png` | The same figures as a mask, for use on black | Tracking and the order panel |
| `noon.jpg`, `noon-tall.jpg` | A plate of souvlaki at noon, wide and upright | The home page after the pot |
| 34 dish pictures (`<dish>.jpg`) | Each dish that is chosen by eye | The menu and the dish window |
| `table.jpg` | The five spreads from above | The menu |
| `cup.jpg` | The goat inside a kylix | The page about the pot |
| `room.jpg` | The dining room at noon | The visit page |
| `share.jpg` | The headline and the first figures | Link previews |

## How they were made

31 pictures were generated, about 70 credits: six sections of the frieze at 4k (one
was made first and served as the reference for the other five), and 25 photographs at
2k, some with two or three dishes side by side to save generations. One was made
again: two lamb chops had two bones each.

What was changed by hand afterwards, also written down for each file in
`photos.provenance.json`:

- The figures were cut from the clay by colour, so the incised lines are holes that show
  the page's own clay; the cream, purple and red paint was laid back in one set of
  pigments. A beak was taken off the octopus.
- Pictures of several dishes were cut apart.
- The taramosalata came out pink. It was turned to the cream of real cod roe, because the
  menu says that it should not be pink.
- `share.jpg` is composed from the figures, a drawn ground and real type.

## Licence

The starter's code is MIT. The pictures are not covered by that licence;
they come with their own terms:

- **You may** use, copy, crop, resize and publish them as part of a website
  built from this starter, for yourself or for a client.
- **Say they are AI-generated** wherever a live site still shows one (the
  footer line above does it; keep it). Never present them as photographs of
  real food or as made by a person. Where you are, the law may ask for more
  (for example the EU AI Act's labelling rules): that part is yours.
- **You may not** sell or hand them out on their own (as stock, a picture
  pack or part of another template). You may not use them, or anything made
  from them, to train, fine-tune or distil any AI or machine-learning model.
- **Keep the marking.** Every file carries XMP metadata. It says the file is
  AI-generated (IPTC digital source type `trainedAlgorithmicMedia`) and may
  not be used for AI training (PLUS data mining
  `DMI-PROHIBITED-AIMLTRAINING`). It also holds the generation job id and
  these terms. Do not strip it.
- **Keep the provenance records.** `provenance/c2pa/` holds, for every picture whose original
  carried one, its signed C2PA manifest (OpenAI's and Higgsfield's), unchanged;
  `photos.provenance.json` says which one belongs to which picture. Hand them
  on with the pictures.
- **No exclusivity, no warranty.** The same model can produce similar images,
  and AI-generated images may have no copyright protection.

The pictures were generated under Higgsfield's Terms of Use (version of
2026-10-23, §4.4), which let the account holder sublicense their rights in
generated images to third parties.

Fonts: GFS Neohellenic and Alegreya Sans, both under the SIL Open Font License,
self-hosted from the `@fontsource` packages.
