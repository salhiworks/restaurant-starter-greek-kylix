# Kylix — The frieze

**Live demo:** https://restaurant-demo-greek-kylix.vercel.app (simulated orders; the dashboard is included, and changes stay in your browser).

An ordering website for a Greek kitchen, built on the Profit Studio Restaurant &
Ordering Engine. The page is a fired clay pot. Under a headline cut one letter to
a square, a painted frieze turns around its belly: a cook, a fisherman, a baker and
a goat that wants the salad. The name under each figure opens the dish it is
making. While an order is tracked, five of the figures stand on one line and each
is painted when the restaurant reaches its step. Menu, pickup and delivery,
scheduled orders, checkout, live tracking and the restaurant's dashboard are included.

Kylix is a fictional business; its pictures are AI illustrations (`PHOTOS.md`).

```sh
npm install
npm run dev            # preview on http://127.0.0.1:5800 (simulated orders, no dashboard)
npm run build:demo     # the public demo in dist/ (demo dashboard, simulated orders)
npm run serve:demo     # serve that build locally
npm run build          # production (needs the restaurant's two public Supabase values)
npm test               # content, business data, fictional data and the three builds
```

Read `AGENTS.md` before changing anything, `CUSTOMIZE.md` for what to change
and where, `RESTAURANT_ENGINE.md` for how the three modes work, and
`DESIGN.md` for why it looks the way it does.

Code: MIT. Pictures: their own terms, in `PHOTOS.md`.
