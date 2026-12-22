# Making Kylix yours

Most of the site is changed in the restaurant's dashboard, without touching
code. A few things are set once in the files, before the first deploy.

## In the dashboard (no code)

- **Menu, prices, sizes and choices, what is sold out, opening and ordering
  hours, closures, delivery areas, payment methods, tax, pausing orders.** The
  website shows them as the dashboard sets them.
- **Allergens** are set per item. An item should list everything its choices can
  bring too, as "may contain" when it depends on the choice.
- **Menu pictures:** add a photograph of your own to each item in the Menu
  section, at least 1400 px wide, in hard daylight if you can. A dish without a
  picture is set in words, and its window shows the figure that makes it.
- **The Website page** (fields declared in `src/content/schema.ts`):
  - *Name and clay:* the name, what and where, and the colour of the clay (three
    choices, or your own as long as black stays readable on it). The painted
    figures are cut out, so they sit on any clay.
  - *The first screen:* the inscription (every letter gets a square; the lines
    break by themselves) and the figures around the pot, each with its dish.
  - *Noon:* the large photograph after the pot, wide and upright, and its dish.
  - *The menu on the page:* a layout, a ground and a figure for each category. A
    category you leave out is still shown.
  - *Greek names:* the word beside a dish. Ask someone who reads Greek.
  - *Note over the menu*, *The pot* (the story), *The room* (the visit page) and
    *Footer*.

  Save a draft, look at it in the preview beside the fields, then publish.
  Earlier versions stay in History.

## In the files, once, before the first deploy

- **`index.html`:** the title, the description, the link-preview (Open Graph)
  tags and the `Restaurant` structured data. Search engines and link previews
  read this file as it is, before any published words arrive, so write your
  own name, street, city, phone and email here (the words should match what
  you publish on the Website page).
- **The link preview:** `public/photos/share.jpg` (1200 × 630) is a file,
  not a field.
- **The AI illustrations:** every food and room picture in this starter is an
  AI illustration made for the demo. Replace them with photographs of your own
  food and room before you open (`PHOTOS.md` lists each one, where it appears
  and its terms). Until the last one is replaced, the footer of your live site
  carries one small line saying the food pictures were made with AI.
- **The favicon:** `public/favicon.svg` is a kylix, black on clay.
- **The first picture:** `index.html` preloads the first figure of the frieze. If
  another figure opens your page, change the file name there, or remove the line.

## The look

- **Colours and type** are CSS variables at the top of `src/styles.css`. The clay
  comes from the dashboard; slip black, chalk and oxblood are set there. What is cut
  (names, headings, prices) is GFS Neohellenic; what is read is Alegreya Sans.
  Both have Latin and Greek and both are self-hosted.
- **Figures** are files (`public/photos/fig-*.png`), sized in `src/figures.json`
  and described in `src/lib/figures.ts`. All stand on one ground line.
- **Keep it usable:** text contrast of at least 4.5:1, touch targets of at
  least 44 × 44 px, a visible focus ring, no sideways scrolling from 320 px
  up, and no motion when the visitor asks for reduced motion.
- **The dashboard's colour** is the `accent` and `accentText` props in
  `src/site/Admin.tsx`. The dashboard itself stays as the engine makes it.

## The demo restaurant

`src/demo/fixture.json` is the demo's menu, settings, hours and delivery
areas: a snapshot of what the engine returns, made by
`npm run snapshot-fixture` from a local engine database. Keep it fictional:
no real people, phone numbers or addresses (555-0100 to 555-0199 numbers and
`.example` domains are reserved for fiction; `npm test` checks this).

## Do not change

- The demo and preview notices in the footer and above "Place order", the
  "Demo order" labels and the "Demo dashboard" line (translate them if you
  need to; do not remove them).
- The mode logic in `src/lib/engine.ts`.
- The hidden spam-trap field in checkout.
- The tracking link format (`/track#t=…`).
- A field id in `src/content/schema.ts` that has been published: add new
  fields instead (and raise the schema's `version`).
