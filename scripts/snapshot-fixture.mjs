#!/usr/bin/env node
// Builds Kylix's demo fixture from REAL engine output (contract C-16).
//
// It creates a throwaway database on the engine's LOCAL stack (Postgres
// template + PostgREST + Supabase Auth, all on this computer), configures the
// fictional restaurant through the engine's own owner API — exactly what an
// owner would do in the dashboard — and snapshots what the database returns:
// the admin menu, settings and configuration. It also records real quotes for
// varied carts (src/demo/parity.json) so the demo engine can be checked
// against the database (tests/demo-parity.test.mjs).
//
// Needs the engine's private workspace (the sibling restaurant-engine repo,
// with `npm run db:start` running):
//   RTE_WORKSPACE=../../../restaurant-engine npm run snapshot-fixture
// Local only; it never contacts a hosted service. Fictional business,
// reserved example domains, 555-01xx phone numbers.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const workspace = path.resolve(process.env.RTE_WORKSPACE || path.join(site, '..', '..', '..', 'restaurant-engine'));
if (!fs.existsSync(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'))) {
  console.error(`The engine workspace was not found at ${workspace}. Set RTE_WORKSPACE.`);
  process.exit(1);
}
// An isolated database, state file and ports: never the engine's own preview.
const DB = 'rte_kylix_fixture';
process.env.RTE_HARNESS_DB = DB;
process.env.RTE_HARNESS_STATE = path.join(os.tmpdir(), 'rte-kylix-fixture.json');
process.env.RTE_HARNESS_GATEWAY_PORT = '55061';
process.env.RTE_HARNESS_POSTGREST_PORT = '55062';
process.env.RTE_HARNESS_AUTH_PORT = '55063';
const { prepareDatabase, startStack } = await import(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'));
const H = await import(path.join(workspace, 'apps', 'admin-harness', 'scripts', 'harness.mjs'));

const OWNER = { email: 'owner@kylix.example', password: 'kylix-owner-local-only' };
const PHOTOS = JSON.parse(fs.readFileSync(path.join(site, 'src', 'demo', 'photos.json'), 'utf8'));

await prepareDatabase(DB, { fresh: true, auth: true });
const stack = await startStack({ database: DB, auth: true, siteUrl: 'http://127.0.0.1:5800', gatewayPort: 55061, postgrestPort: 55062, authPort: 55063 });
try {
  const service = H.serviceClient();
  const created = await service.auth.admin.createUser({ email: OWNER.email, password: OWNER.password, email_confirm: true });
  if (created.error) throw new Error(created.error.message);
  await H.superuser((db) => db.query("select restaurant.grant_role($1, 'owner')", [OWNER.email]));
  const owner = await H.signedIn(OWNER);
  const call = (fn, args) => H.call(owner, fn, args);

  // ---- The business -------------------------------------------------------
  await call('restaurant_admin_update_settings', {
    p_patch: {
      businessName: 'Kylix', phone: '+14105550147', email: 'hello@kylix.example',
      addressLine1: '512 South Halvard Street', locality: 'Baltimore', region: 'MD', postcode: '21224', countryCode: 'US',
      currency: 'USD', locale: 'en-US', timeZone: 'America/New_York',
      pickupEnabled: true, pickupPrepMinutes: 25, deliveryEnabled: true, deliveryPrepMinutes: 50,
      acceptanceMode: 'manual', acceptanceExpiryMinutes: 10, laterTodayEnabled: true, scheduledDaysAhead: 3, slotMinutes: 15,
      // One rate on everything, for the demonstration. What is taxed, and at what rate, is the owner's to check.
      taxMode: 'exclusive', taxRatePpm: 60000, taxLabel: 'Sales tax', taxDeliveryFee: false,
    },
  });
  const P = (weekday, opens, closes) => ({ weekday, opens, closes });
  // Closed on Mondays; lunch from noon, later on Fridays and Saturdays.
  await call('restaurant_admin_save_hours', {
    p_kind: 'opening',
    p_hours: [...[2, 3, 4].map((d) => P(d, '12:00', '22:00')), P(5, '12:00', '23:00'), P(6, '12:00', '23:00'), P(7, '12:00', '21:00')],
  });
  // Online ordering around the clock, so the DEMO takes orders whenever someone
  // tries it (a demo convenience: a real restaurant sets its own ordering hours).
  await call('restaurant_admin_save_hours', { p_kind: 'ordering', p_hours: [1, 2, 3, 4, 5, 6, 7].map((d) => P(d, '00:00', '00:00')) });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Greektown & Highlandtown', fee: 299, minimum: 2000, freeOver: 6000, active: true } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Canton & Fells Point', fee: 399, minimum: 2500, active: true, postcodes: [{ postcode: '21231' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Federal Hill & Locust Point', fee: 599, minimum: 3500, active: true, postcodes: [{ postcode: '21230' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Hampden', fee: 799, minimum: 5000, active: false, postcodes: [{ postcode: '21211' }] } });
  await call('restaurant_admin_save_payment_methods', { p_methods: [{ code: 'cash', enabled: true, pickup: true, delivery: true }, { code: 'card_in_person', enabled: true, pickup: true, delivery: true }] });

  // ---- Option groups --------------------------------------------------------
  // What an option brings into a dish. Every dish that offers it says "may contain" (unless it already
  // "contains" it), so a choice never adds an allergen the page did not mention. Wine vinegar brings sulphites;
  // the fries share a fryer with floured things.
  const BRINGS = {
    'Warm pita': ['gluten'],
    'Tzatziki': ['milk', 'sulphites'],
    'Tirokafteri': ['milk', 'sulphites'],
    'Mustard and yogurt': ['milk', 'mustard', 'sulphites'],
    'Fries, in with it': ['gluten'],
    'Fries with oregano': ['gluten'],
    'Small horiatiki': ['milk', 'sulphites'],
    'Feta': ['milk'],
    'Another pita': ['gluten'],
    'Pickled peppers': ['sulphites'],
    'Grilled octopus': ['molluscs', 'sulphites'],
    'More feta': ['milk'],
    'Barley rusk': ['gluten'],
    'Honey and walnuts': ['nuts'],
    'Honey and sesame': ['sesame'],
    'Thick yogurt beside them': ['milk'],
    'A little milk': ['milk'],
    'Cold milk foam': ['milk'],
    'Oat foam': ['gluten'],
  };
  const broughtBy = new Map();
  const group = async (g) => {
    const { id } = await call('restaurant_admin_save_modifier_group', { p_group: g });
    broughtBy.set(id, g.options.flatMap((x) => BRINGS[x.name] ?? []));
    return id;
  };
  const withOptions = (i) => {
    if (!i.allergens) return i;
    const stated = new Set(i.allergens.map((x) => x.code));
    const added = [...new Set((i.groupIds ?? []).flatMap((id) => broughtBy.get(id) ?? []))].filter((code) => !stated.has(code));
    // A dish is not called gluten-free or dairy-free when one of its own options is not.
    const off = [added.includes('gluten') && 'gluten_free', added.includes('milk') && 'dairy_free'];
    return {
      ...i,
      allergens: [...i.allergens, ...added.map((code) => ({ code, level: 'may_contain' }))],
      ...(i.dietaryTags ? { dietaryTags: i.dietaryTags.filter((tag) => !off.includes(tag)) } : {}),
    };
  };
  const o = (name, priceDelta = 0, isDefault = false) => ({ name, priceDelta, isDefault });
  const dip = await group({ name: 'To dip', min: 1, max: 1, options: [o('Warm pita', 0, true), o('Cucumber, pepper and radish')] });
  const sauce = await group({ name: 'Sauce', min: 1, max: 1, options: [o('Tzatziki', 0, true), o('Tirokafteri'), o('Mustard and yogurt'), o('Lemon and oil'), o('No sauce')] });
  const inside = await group({ name: 'In with it', min: 0, max: 3, options: [o('Tomato', 0, true), o('Red onion and parsley', 0, true), o('Fries, in with it', 0, true)] });
  const extras = await group({ name: 'Extra', min: 0, max: 4, options: [o('One more skewer or portion', 550), o('Feta', 250), o('Another pita', 200), o('Pickled peppers', 100)] });
  const side = await group({ name: 'Beside it', min: 1, max: 1, options: [o('Lemon potatoes', 0, true), o('Fries with oregano'), o('Horta'), o('Small horiatiki', 300)] });
  const sides = await group({ name: 'Beside it, choose two', min: 2, max: 2, options: [o('Lemon potatoes', 0, true), o('Fries with oregano', 0, true), o('Horta'), o('Small horiatiki', 300)] });
  const onSalad = await group({ name: 'Add to it', min: 0, max: 2, options: [o('Grilled chicken', 700), o('Grilled octopus', 1100), o('More feta', 400), o('Barley rusk', 200)] });
  const withFeta = await group({ name: 'On the side', min: 0, max: 2, options: [o('Feta', 250), o('Another pita', 200)] });
  const topping = await group({ name: 'Over them', min: 1, max: 1, options: [o('Honey and walnuts', 0, true), o('Honey and sesame'), o('Honey and cinnamon')] });
  const besideSweet = await group({ name: 'And', min: 0, max: 1, options: [o('Thick yogurt beside them', 300)] });
  const sugar = await group({ name: 'Sugar', min: 1, max: 1, options: [o('None'), o('Medium', 0, true), o('Sweet')] });
  const splash = await group({ name: 'Milk', min: 0, max: 1, options: [o('A little milk')] });
  const foam = await group({ name: 'Foam', min: 1, max: 1, options: [o('Cold milk foam', 0, true), o('Oat foam', 75)] });

  // ---- Menu -------------------------------------------------------------------
  const cat = async (c) => (await call('restaurant_admin_save_category', { p_category: c })).id;
  const grill = await cat({ name: 'Souvlaki & gyro', description: 'Over charcoal, turned by hand.' });
  const spreads = await cat({ name: 'Spreads', description: 'With warm pita, or vegetables to dip.' });
  const meze = await cat({ name: 'Meze', description: 'Small plates. Two each is about right.' });
  const salads = await cat({ name: 'Salads', description: 'Oil, lemon, and very little else.' });
  const oven = await cat({ name: 'From the oven', description: 'Baked in the morning, better by dinner.' });
  const fish = await cat({ name: 'Fish off the grill', description: 'Lemon, oil, oregano.' });
  const small = await cat({ name: 'Sides', description: '' });
  const sweets = await cat({ name: 'Sweets', description: 'Honey, mostly.' });
  const drinks = await cat({ name: 'Drinks', description: '' });

  const A = (codes, may = []) => ({ allergenInfo: 'provided', allergens: [...codes.map((code) => ({ code, level: 'contains' })), ...may.map((code) => ({ code, level: 'may_contain' }))] });
  const v = (name, price) => ({ name, price });
  const ids = {};
  const item = async (i) => { ids[i.name] = (await call('restaurant_admin_save_item', { p_item: { allowInstructions: true, maxQuantity: 12, ...withOptions(i) } })).id; return ids[i.name]; };
  const VEGAN = ['vegan', 'gluten_free'];
  const pitaOrPlate = (a, b) => [v('In a pita', a), v('On a plate', b)];

  // A pita is wheat, and the sauce it comes with is tzatziki: both are "contains", whatever is chosen after.
  await item({ categoryId: grill, name: 'Pork souvlaki', description: 'Pork neck, oregano, lemon. The plate is two skewers with pita.', variants: pitaOrPlate(1250, 1950), groupIds: [sauce, inside, extras], ...A(['gluten', 'milk', 'sulphites']) });
  await item({ categoryId: grill, name: 'Chicken souvlaki', description: 'Thigh, a night in yogurt and lemon. The plate is two skewers with pita.', variants: pitaOrPlate(1250, 1950), groupIds: [sauce, inside, extras], ...A(['gluten', 'milk', 'sulphites']) });
  await item({ categoryId: grill, name: 'Pork gyro', description: 'Stacked here, shaved off the spit where it is crisp.', variants: pitaOrPlate(1300, 2050), groupIds: [sauce, inside, extras], ...A(['gluten', 'milk', 'sulphites']) });
  await item({ categoryId: grill, name: 'Talagani and peppers', description: 'Grilled sheep’s cheese, sweet peppers, honey and thyme.', variants: pitaOrPlate(1200, 1800), groupIds: [sauce, inside, extras], ...A(['gluten', 'milk', 'sulphites']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: grill, name: 'Lamb chops', description: 'Five thin ones. Pick them up.', price: 3200, groupIds: [side], ...A([]), dietaryTags: ['gluten_free', 'dairy_free'] });
  await item({ categoryId: grill, name: 'Mixed grill', description: 'Pork and chicken souvlaki, lamb chops, sausage, pita, tzatziki.', variants: [v('For two', 5200), v('For four', 9800)], groupIds: [sides], ...A(['gluten', 'milk', 'sulphites']) });

  await item({ categoryId: spreads, name: 'Tzatziki', description: 'Strained yogurt, cucumber, a lot of garlic.', price: 950, groupIds: [dip], ...A(['gluten', 'milk', 'sulphites']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: spreads, name: 'Tirokafteri', description: 'Feta whipped with roasted hot peppers.', price: 1050, groupIds: [dip], ...A(['gluten', 'milk', 'sulphites']), dietaryTags: ['vegetarian', 'spicy'] });
  await item({ categoryId: spreads, name: 'Melitzanosalata', description: 'Eggplant burned black, peeled, chopped by hand.', price: 1050, groupIds: [dip], ...A(['gluten', 'sulphites']), dietaryTags: ['vegan'] });
  await item({ categoryId: spreads, name: 'Taramosalata', description: 'Cured cod roe, bread, lemon. It should not be pink.', price: 1150, groupIds: [dip], ...A(['gluten', 'fish']), dietaryTags: ['dairy_free'] });
  await item({ categoryId: spreads, name: 'Fava', description: 'Yellow split peas, capers, raw onion.', price: 1000, groupIds: [dip], ...A(['gluten', 'sulphites']), dietaryTags: ['vegan'] });
  await item({ categoryId: spreads, name: 'All five spreads', description: 'A bowl of each and four pitas.', price: 2900, ...A(['gluten', 'milk', 'fish', 'sulphites']) });

  await item({ categoryId: meze, name: 'Grilled octopus', description: 'Hung, simmered, then charred. On fava, with oil and red wine vinegar.', price: 2200, ...A(['molluscs', 'sulphites']), dietaryTags: ['gluten_free', 'dairy_free'] });
  await item({ categoryId: meze, name: 'Saganaki', description: 'Kefalograviera fried to a hard gold crust. Squeeze the lemon.', price: 1450, ...A(['milk', 'gluten']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: meze, name: 'Shrimp saganaki', description: 'Head-on shrimp in tomato, chili and melting feta.', price: 1900, groupIds: [withFeta], ...A(['crustaceans', 'milk', 'sulphites']), dietaryTags: ['gluten_free', 'spicy'] });
  await item({ categoryId: meze, name: 'Dolmades', description: 'Vine leaves, rice, dill, mint. Cold, with lemon.', price: 1200, ...A([], ['sulphites']), dietaryTags: VEGAN });
  await item({ categoryId: meze, name: 'Keftedes', description: 'Beef and pork meatballs, mint, a crisp outside.', price: 1400, groupIds: [sauce], ...A(['gluten', 'eggs', 'milk', 'sulphites']) });
  await item({ categoryId: meze, name: 'Gigantes', description: 'Giant beans baked slowly in tomato and celery.', price: 1200, groupIds: [withFeta], ...A(['celery']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: meze, name: 'Spanakopita', description: 'Spinach, leek, feta, hand-pulled pastry.', price: 1250, ...A(['gluten', 'milk', 'eggs'], ['sesame']), dietaryTags: ['vegetarian'] });

  await item({ categoryId: salads, name: 'Horiatiki', description: 'Tomato, cucumber, pepper, onion, olives, a slab of feta. No lettuce.', variants: [v('For one', 1450), v('For the table', 2300)], groupIds: [onSalad], ...A(['milk', 'sulphites']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: salads, name: 'Maroulosalata', description: 'Here is the lettuce. Romaine, scallion, dill, lemon.', price: 1200, groupIds: [onSalad], ...A([]), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: salads, name: 'Dakos', description: 'Barley rusk, grated tomato, soft mizithra, capers, an olive.', price: 1400, ...A(['gluten', 'milk', 'sulphites']), dietaryTags: ['vegetarian'] });

  await item({ categoryId: oven, name: 'Moussaka', description: 'Eggplant, potato, beef and cinnamon, two inches of béchamel.', price: 2200, ...A(['gluten', 'milk', 'eggs', 'sulphites']) });
  await item({ categoryId: oven, name: 'Pastitsio', description: 'Long pasta tubes, beef, béchamel. The corner piece if you ask.', price: 2000, ...A(['gluten', 'milk', 'eggs', 'sulphites']) });
  await item({ categoryId: oven, name: 'Lamb kleftiko', description: 'Shoulder and potatoes, five hours sealed in paper.', price: 2900, ...A(['sulphites']), dietaryTags: ['gluten_free', 'dairy_free'] });
  await item({ categoryId: oven, name: 'Gemista', description: 'Tomatoes and a pepper stuffed with rice and herbs, potatoes in the pan.', price: 1850, groupIds: [withFeta], ...A([]), dietaryTags: ['vegetarian', 'gluten_free'] });

  await item({ categoryId: fish, name: 'Whole branzino', description: 'On the bone, charred skin, lemon and oil.', price: 3400, groupIds: [side], ...A(['fish']), dietaryTags: ['gluten_free', 'dairy_free'] });
  await item({ categoryId: fish, name: 'Swordfish souvlaki', description: 'Big cubes, green pepper, onion, lemon.', price: 2700, groupIds: [side], ...A(['fish']), dietaryTags: ['gluten_free', 'dairy_free'] });
  await item({ categoryId: fish, name: 'Sardines', description: 'Whole, coarse salt, lemon. When the boat has them.', price: 1900, groupIds: [side], ...A(['fish']), dietaryTags: ['gluten_free', 'dairy_free'] });

  await item({ categoryId: small, name: 'Lemon potatoes', description: 'Roasted in lemon and oil until the edges catch.', price: 900, ...A([]), dietaryTags: VEGAN });
  await item({ categoryId: small, name: 'Fries with oregano', description: 'Hand-cut, sea salt.', price: 700, ...A([], ['gluten']), dietaryTags: ['vegan'] });
  await item({ categoryId: small, name: 'Horta', description: 'Bitter greens, boiled soft, oil and lemon.', price: 850, ...A([]), dietaryTags: VEGAN });
  await item({ categoryId: small, name: 'Feta, oil, oregano', description: 'A slab.', price: 900, ...A(['milk']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: small, name: 'Two warm pitas', description: 'Off the grill, brushed with oil.', price: 400, ...A(['gluten']), dietaryTags: ['vegan'] });

  await item({ categoryId: sweets, name: 'Loukoumades', description: 'Fried dough, hot honey. They do not wait.', variants: [v('Eight', 950), v('Sixteen', 1600)], groupIds: [topping, besideSweet], ...A(['gluten', 'nuts']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: sweets, name: 'Baklava', description: 'Walnuts, butter, forty sheets.', price: 850, ...A(['gluten', 'nuts', 'milk']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: sweets, name: 'Galaktoboureko', description: 'Semolina custard in crisp pastry, lemon syrup.', price: 900, ...A(['gluten', 'milk', 'eggs']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: sweets, name: 'Yogurt and honey', description: 'Strained yogurt, thyme honey, walnuts.', price: 900, ...A(['milk', 'nuts']), dietaryTags: ['vegetarian', 'gluten_free'] });

  await item({ categoryId: drinks, name: 'Freddo espresso', description: 'Two shots, shaken over ice.', price: 550, groupIds: [sugar], ...A([]), dietaryTags: VEGAN });
  await item({ categoryId: drinks, name: 'Freddo cappuccino', description: 'The same, under cold foam.', price: 625, groupIds: [sugar, foam], ...A(['milk']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: drinks, name: 'Frappé', description: 'Instant coffee, beaten to foam. Proudly.', price: 500, groupIds: [sugar, splash], ...A([]), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: drinks, name: 'Sour cherry', description: 'Cherry syrup, cold water, ice.', price: 525, ...A([]), dietaryTags: VEGAN });
  await item({ categoryId: drinks, name: 'Lemonade with mint', description: 'Squeezed when you order.', price: 525, ...A([]), dietaryTags: VEGAN });
  await item({ categoryId: drinks, name: 'Mountain tea', description: 'Hot, with thyme honey beside it.', price: 450, ...A([]), dietaryTags: ['vegetarian', 'gluten_free', 'dairy_free'] });

  // Today: no sardines, and the grill has no room for four more (the engine marks them; the site only shows it).
  const adminMenu = await call('restaurant_admin_get_menu');
  const all = () => adminMenu.categories.flatMap((c) => c.items);
  const forFour = all().find((i) => i.id === ids['Mixed grill']).variants.find((x) => x.name === 'For four');
  // Sold out "until I turn it back on", so the demo's examples never expire (a dated "available again"
  // time would quietly end them). Real restaurants choose their own; production behaviour is unchanged.
  await call('restaurant_admin_set_sold_out', { p_kind: 'variant', p_id: forFour.id, p_until: 'indefinitely' });
  await call('restaurant_admin_set_sold_out', { p_kind: 'item', p_id: ids['Sardines'], p_until: 'indefinitely' });
  // The engine opens online ordering only after one test order went through the kitchen.
  const tcart = { fulfillment: { method: 'pickup' }, lines: [{ itemId: ids['Lemon potatoes'], quantity: 1 }] };
  const tq = await call('restaurant_admin_quote_test_order', { p_cart: tcart });
  const tr = await call('restaurant_admin_place_test_order', {
    p_request: { idempotencyKey: crypto.randomBytes(32).toString('base64url'), cart: tcart, quoteFingerprint: tq.fingerprint, customer: { name: 'Test order', phone: '+14105550100', email: OWNER.email }, paymentMethod: 'cash' },
  });
  const tid = await H.idOf(owner, tr.code);
  for (const to of ['accepted', 'preparing', 'ready', 'completed']) await H.transition(owner, tid, to);
  await call('restaurant_admin_open_ordering');

  // ---- Snapshot -------------------------------------------------------------
  const menu = await call('restaurant_admin_get_menu');
  const settings = await call('restaurant_admin_get_settings');
  const configuration = await call('restaurant_admin_get_configuration');
  // Photos are the starter's own files (public/photos), listed by item name in src/demo/photos.json.
  const missingPhotos = [];
  for (const c of menu.categories) for (const i of c.items) {
    const file = PHOTOS.items[i.name];
    if (file) {
      if (!fs.existsSync(path.join(site, 'public', file))) missingPhotos.push(file);
      i.image = file;
    }
  }
  const pick = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));
  const fixture = {
    format: 'restaurant-engine-demo-fixture@1',
    source: 'Snapshot of restaurant_admin_get_menu / _get_settings / _get_configuration from a local engine database configured by scripts/snapshot-fixture.mjs (fictional data).',
    menu: { ...menu, revision: 1 },
    settings: pick(settings, ['businessName', 'phone', 'email', 'addressLine1', 'addressLine2', 'locality', 'region', 'postcode', 'countryCode',
      'currency', 'locale', 'timeZone', 'taxMode', 'taxRatePpm', 'taxLabel', 'taxDeliveryFee', 'acceptanceMode', 'acceptanceExpiryMinutes',
      'emailRequired', 'pickupEnabled', 'pickupPrepMinutes', 'pickupMinimum', 'deliveryEnabled', 'deliveryPrepMinutes', 'laterTodayEnabled',
      'scheduledDaysAhead', 'slotMinutes', 'slotCapacity', 'maxLines', 'maxQuantityPerLine', 'maxItemsPerOrder', 'maxOpenOrdersPerPhone',
      'ordersPerHourCap', 'retentionDays', 'trackingAccessDays']),
    configuration: { hours: configuration.hours, closures: [], deliveryZones: configuration.deliveryZones, paymentMethods: configuration.paymentMethods },
  };

  // ---- Parity evidence: the public menu and real quotes for varied carts ----
  const visitor = H.client();
  const publicMenu = await H.call(visitor, 'restaurant_get_menu');
  const status = await H.call(visitor, 'restaurant_get_ordering_status');
  const orderable = publicMenu.categories.flatMap((c) => c.items).filter((i) => i.available && (i.variants.length ? i.variants.some((x) => x.available) : i.price !== null));
  let seed = 61;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const choice = (a) => a[Math.floor(rand() * a.length)];
  const zones = status.methods.delivery.zones ?? [];
  const carts = [];
  for (let n = 0; n < 60; n++) {
    const lines = [];
    for (let k = 0, count = 1 + Math.floor(rand() * 4); k < count; k++) {
      const it = choice(orderable);
      const line = { itemId: it.id, quantity: 1 + Math.floor(rand() * 3) };
      if (it.variants.length) line.variantId = choice(it.variants.filter((x) => x.available)).id;
      const options = [];
      for (const g of it.modifierGroups) {
        const avail = g.options.filter((x) => x.available);
        const want = Math.max(g.min, Math.floor(rand() * 3));
        for (const op of avail.slice(0, Math.min(want, g.max ?? want, avail.length))) options.push(op.id);
      }
      if (options.length) line.options = options;
      lines.push(line);
    }
    const zone = choice(zones);
    carts.push({ fulfillment: n % 3 === 0 && zone ? { method: 'delivery', zoneId: zone.id, ...(zone.postcodeRequired ? { postcode: zone.name.startsWith('Federal') ? '21230' : '21231' } : {}) } : { method: 'pickup' }, lines });
  }
  const sized = orderable.find((i) => i.variants.length);
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: sized.id, quantity: 1 }] }); // a missing size: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: ids['Sardines'], quantity: 1 }] }); // sold out: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [] });
  const quotes = [];
  for (const cart of carts) {
    const { data } = await visitor.rpc('restaurant_quote', { p_cart: cart });
    quotes.push({ cart, answer: data });
  }

  fs.writeFileSync(path.join(site, 'src', 'demo', 'fixture.json'), `${JSON.stringify(fixture, null, 2)}\n`);
  fs.writeFileSync(path.join(site, 'src', 'demo', 'parity.json'), `${JSON.stringify({ publicMenu, quotes }, null, 2)}\n`);
  const items = menu.categories.reduce((n, c) => n + c.items.length, 0);
  console.log(`Wrote src/demo/fixture.json: ${menu.categories.length} categories, ${items} items, ${menu.modifierGroups.length} option groups, ${configuration.deliveryZones.length} delivery areas.`);
  console.log(`Wrote src/demo/parity.json: ${quotes.length} real quotes (${quotes.filter((q) => q.answer.ok).length} priced, ${quotes.filter((q) => !q.answer.ok).length} refused).`);
  if (missingPhotos.length) console.log(`Photos listed but not in public/: ${missingPhotos.join(', ')}`);
} finally {
  await stack.stop();
  await H.superuser(async () => {}).catch(() => {});
}
process.exit(0);
