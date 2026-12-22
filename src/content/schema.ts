// What the restaurant owner may change on this website from the dashboard
// (Website page). The starter owns the design; the engine owns the menu,
// prices, hours, delivery areas and ordering. Fictional business, en-US.
//
// Field ids are a contract with stored values: add new ids, never reuse or
// rename one (a removed id's value is simply ignored). Bump `version` when
// the schema changes.
import { defineSiteContent } from '@profitstudio/restaurant-engine';

const photo = (path: string, alt: string, w: number, h: number) => ({ $t: 'image' as const, path, alt, w, h });
const MENU_NAME = 'Exactly as it is written on your menu.';
/** The painted figures. Their drawings and descriptions are in src/lib/figures.ts. */
const FIGURE = [
  { value: 'cook', label: 'The cook, turning skewers' }, { value: 'boy', label: 'The boy with the skewers' }, { value: 'octopus', label: 'The fisherman and the octopus' },
  { value: 'fish', label: 'The man carrying fish' }, { value: 'bread', label: 'The woman with the bread' }, { value: 'oven', label: 'The baker at the oven' },
  { value: 'goat', label: 'The goat and the salad' }, { value: 'oil', label: 'The man pouring oil' }, { value: 'scribe', label: 'The one who writes it down' },
  { value: 'dough', label: 'The dough fryer and the thief' }, { value: 'parcel', label: 'The woman with the parcel' }, { value: 'rider', label: 'The donkey rider' }, { value: 'diner', label: 'The one who eats' },
];

export const KYLIX_CONTENT = defineSiteContent({
  starterId: 'greek-kylix',
  version: 1,
  sections: [
    {
      id: 'brand',
      label: 'Name and clay',
      description: 'The name on the line under the frieze, and the colour of the whole pot.',
      fields: [
        { id: 'brand.name', kind: 'text', label: 'Restaurant name', help: 'On every page and in the browser tab. Short names look best.', default: 'Kylix', maxLength: 22, required: true },
        { id: 'brand.what', kind: 'text', label: 'What and where', help: 'A few words: the kind of kitchen and the city.', default: 'Greek kitchen in Baltimore', maxLength: 44, required: true },
        { id: 'brand.accent', kind: 'color', label: 'Clay', help: 'The ground of every page. The painted figures are cut out, so they always sit on this colour. Black has to stay easy to read on it.', default: '#d9622b', contrastWith: '#17110e', minContrast: 5, options: ['#d9622b', '#d27a4a', '#cf9a63'] },
      ],
    },
    {
      id: 'hero',
      label: 'The first screen',
      description: 'The inscription, and which dish each painted figure is making.',
      fields: [
        { id: 'hero.line', kind: 'text', label: 'Inscription', help: 'Up to about eight short words. Every letter gets a square of its own and the lines break by themselves.', default: 'Everyone here is making dinner except the goat', maxLength: 60, required: true },
        {
          id: 'hero.figures', kind: 'list', label: 'Figures around the pot', help: 'In the order they go round. Pressing a figure opens its dish; a dish that is not on your menu is left out and the figure stays.', itemLabel: 'Figure', max: 13,
          fields: [
            { id: 'figure', kind: 'choice', label: 'Figure', default: 'cook', options: FIGURE },
            { id: 'item', kind: 'text', label: 'Dish', help: MENU_NAME, default: '', maxLength: 80 },
          ],
          default: [
            { figure: 'cook', item: 'Pork souvlaki' }, { figure: 'goat', item: 'Horiatiki' }, { figure: 'octopus', item: 'Grilled octopus' }, { figure: 'bread', item: 'All five spreads' },
            { figure: 'oven', item: 'Moussaka' }, { figure: 'rider', item: '' }, { figure: 'fish', item: 'Whole branzino' }, { figure: 'dough', item: 'Loukoumades' },
            { figure: 'oil', item: 'Gigantes' }, { figure: 'diner', item: 'Mixed grill' }, { figure: 'boy', item: 'Chicken souvlaki' },
          ],
        },
      ],
    },
    {
      id: 'noon',
      label: 'Noon (the first photograph)',
      description: 'The photograph that fills the window after the frieze, with one dish to order from it.',
      fields: [
        { id: 'noon.item', kind: 'text', label: 'Dish', help: `${MENU_NAME} Leave empty to show the picture alone.`, default: 'Pork souvlaki', maxLength: 80 },
        { id: 'noon.image', kind: 'image', label: 'Wide picture', help: 'Wide (16:9), in hard sun.', minWidth: 1600, aspectRatio: 16 / 9, altRequired: true, default: photo('photos/noon.jpg', 'Pork souvlaki in a warm pita on sunlit limestone, tomato, red onion and tzatziki spilling out, half a charred lemon beside it', 2560, 1440) },
        { id: 'noon.tall', kind: 'image', label: 'Tall picture, for phones', help: 'Upright (4:5) of the same dish.', minWidth: 1000, aspectRatio: 4 / 5, altRequired: true, default: photo('photos/noon-tall.jpg', 'Pork souvlaki in a warm pita on sunlit limestone, seen from close', 1280, 1600) },
      ],
    },
    {
      id: 'menu',
      label: 'The menu on the page',
      description: 'How each category is laid out. This never hides anything: a category you do not list is still shown.',
      fields: [
        {
          id: 'menu.parts', kind: 'list', label: 'Categories', itemLabel: 'Category', max: 20, help: 'Name each category exactly as on your menu.',
          fields: [
            { id: 'name', kind: 'text', label: 'Category', default: '', maxLength: 80, required: true },
            { id: 'look', kind: 'choice', label: 'Layout', default: 'plates', options: [{ value: 'plates', label: 'A large photograph per dish' }, { value: 'table', label: 'One photograph, the dishes in columns' }, { value: 'words', label: 'Words in columns' }] },
            { id: 'ground', kind: 'choice', label: 'Ground', default: 'clay', options: [{ value: 'clay', label: 'Clay' }, { value: 'black', label: 'Black' }] },
            { id: 'figure', kind: 'choice', label: 'Figure beside the name', default: 'cook', options: FIGURE },
            { id: 'image', kind: 'image', label: 'Photograph of the table', default: null, minWidth: 1600, altRequired: true, help: 'Only for the layout with one photograph. Wide (2:1), from above.' },
          ],
          default: [
            { name: 'Souvlaki & gyro', look: 'plates', ground: 'clay', figure: 'boy', image: null },
            { name: 'Spreads', look: 'table', ground: 'black', figure: 'bread', image: photo('photos/table.jpg', 'Five bowls of spreads on sunlit limestone from above, torn warm pita between them', 2560, 1280) },
            { name: 'Meze', look: 'plates', ground: 'clay', figure: 'octopus', image: null },
            { name: 'Salads', look: 'plates', ground: 'black', figure: 'goat', image: null },
            { name: 'From the oven', look: 'plates', ground: 'clay', figure: 'oven', image: null },
            { name: 'Fish off the grill', look: 'plates', ground: 'black', figure: 'fish', image: null },
            { name: 'Sides', look: 'words', ground: 'clay', figure: 'oil', image: null },
            { name: 'Sweets', look: 'plates', ground: 'black', figure: 'dough', image: null },
            { name: 'Drinks', look: 'words', ground: 'clay', figure: 'diner', image: null },
          ],
        },
      ],
    },
    {
      id: 'words',
      label: 'Greek names',
      description: 'The Greek name set beside a dish. A dish without one is simply shown without it.',
      fields: [
        {
          id: 'words.list', kind: 'list', label: 'Names', itemLabel: 'Name', max: 50, help: 'Ask someone who reads Greek before you add one.',
          fields: [
            { id: 'name', kind: 'text', label: 'Dish', help: MENU_NAME, default: '', maxLength: 80, required: true },
            { id: 'greek', kind: 'text', label: 'In Greek', default: '', maxLength: 60, required: true },
          ],
          default: [
            { name: 'Pork souvlaki', greek: 'Σουβλάκι χοιρινό' }, { name: 'Chicken souvlaki', greek: 'Σουβλάκι κοτόπουλο' }, { name: 'Pork gyro', greek: 'Γύρος χοιρινός' },
            { name: 'Talagani and peppers', greek: 'Ταλαγάνι με πιπεριές' }, { name: 'Lamb chops', greek: 'Παϊδάκια' }, { name: 'Mixed grill', greek: 'Ποικιλία κρεάτων' },
            { name: 'Tzatziki', greek: 'Τζατζίκι' }, { name: 'Tirokafteri', greek: 'Τυροκαυτερή' }, { name: 'Melitzanosalata', greek: 'Μελιτζανοσαλάτα' },
            { name: 'Taramosalata', greek: 'Ταραμοσαλάτα' }, { name: 'Fava', greek: 'Φάβα' }, { name: 'Grilled octopus', greek: 'Χταπόδι στα κάρβουνα' }, { name: 'Saganaki', greek: 'Σαγανάκι' },
            { name: 'Shrimp saganaki', greek: 'Γαρίδες σαγανάκι' }, { name: 'Dolmades', greek: 'Ντολμάδες' }, { name: 'Keftedes', greek: 'Κεφτέδες' }, { name: 'Gigantes', greek: 'Γίγαντες' },
            { name: 'Spanakopita', greek: 'Σπανακόπιτα' }, { name: 'Horiatiki', greek: 'Χωριάτικη' }, { name: 'Maroulosalata', greek: 'Μαρουλοσαλάτα' }, { name: 'Dakos', greek: 'Ντάκος' },
            { name: 'Moussaka', greek: 'Μουσακάς' }, { name: 'Pastitsio', greek: 'Παστίτσιο' }, { name: 'Lamb kleftiko', greek: 'Αρνί κλέφτικο' }, { name: 'Gemista', greek: 'Γεμιστά' },
            { name: 'Whole branzino', greek: 'Λαβράκι' }, { name: 'Swordfish souvlaki', greek: 'Ξιφίας σουβλάκι' }, { name: 'Sardines', greek: 'Σαρδέλες' },
            { name: 'Lemon potatoes', greek: 'Πατάτες λεμονάτες' }, { name: 'Fries with oregano', greek: 'Πατάτες τηγανητές' }, { name: 'Horta', greek: 'Χόρτα' }, { name: 'Feta, oil, oregano', greek: 'Φέτα' }, { name: 'Two warm pitas', greek: 'Πίτες' },
            { name: 'Loukoumades', greek: 'Λουκουμάδες' }, { name: 'Baklava', greek: 'Μπακλαβάς' }, { name: 'Galaktoboureko', greek: 'Γαλακτομπούρεκο' }, { name: 'Yogurt and honey', greek: 'Γιαούρτι με μέλι' },
            { name: 'Freddo espresso', greek: 'Φρέντο εσπρέσο' }, { name: 'Freddo cappuccino', greek: 'Φρέντο καπουτσίνο' }, { name: 'Frappé', greek: 'Φραπέ' }, { name: 'Sour cherry', greek: 'Βυσσινάδα' }, { name: 'Lemonade with mint', greek: 'Λεμονάδα με δυόσμο' }, { name: 'Mountain tea', greek: 'Τσάι του βουνού' },
          ],
        },
      ],
    },
    {
      id: 'notice',
      label: 'Note over the menu',
      description: 'One line for a holiday, a change of hours or news. Switch it off when there is nothing to say.',
      visibility: 'notice.show',
      fields: [
        { id: 'notice.show', kind: 'toggle', label: 'Show the note', help: 'Turn off to hide the note without losing its words.', default: true },
        { id: 'notice.text', kind: 'text', label: 'Message', help: 'One sentence: what is new and when.', default: 'Closed Mondays. The charcoal needs a day off.', maxLength: 110, required: true },
      ],
    },
    {
      id: 'pot',
      label: 'The pot (story page)',
      description: 'The page about the name and the people on the frieze.',
      fields: [
        { id: 'pot.title', kind: 'text', label: 'Heading', default: 'Named after a cup', maxLength: 44, required: true },
        { id: 'pot.intro', kind: 'longText', label: 'Introduction', help: 'Two or three sentences beside the picture.', maxLength: 420, default: 'A kylix is the wide, shallow cup people drank from at dinner in Athens. The painter hid a picture at the bottom, so you had to finish to see it. Ours has the goat.' },
        { id: 'pot.image', kind: 'image', label: 'Picture', help: 'Wide (3:2).', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true, default: photo('photos/cup.jpg', 'A wide black-glazed drinking cup with two handles on sunlit limestone; inside it, in a circle of clay, a painted goat', 2000, 1333) },
        {
          id: 'pot.people', kind: 'list', label: 'Who is on it', itemLabel: 'Figure', max: 13, help: 'One or two sentences each.',
          fields: [
            { id: 'figure', kind: 'choice', label: 'Figure', default: 'cook', options: FIGURE },
            { id: 'title', kind: 'text', label: 'Name', default: '', maxLength: 40, required: true },
            { id: 'text', kind: 'longText', label: 'Text', default: '', maxLength: 260 },
          ],
          default: [
            { figure: 'cook', title: 'The cook', text: 'Turns forty skewers by hand, because a motor cannot see which one is ready.' },
            { figure: 'octopus', title: 'The fisherman', text: 'Beats the octopus on the rock until it is tender. We hang ours instead and simmer it first. The neighbors prefer it.' },
            { figure: 'bread', title: 'The baker', text: 'Pita goes on the grill when your order does. She has never dropped the tray.' },
            { figure: 'oven', title: 'The one at the oven', text: 'Moussaka is baked in the morning and left alone until it holds its shape. He is the one who leaves it alone.' },
            { figure: 'goat', title: 'The goat', text: 'Does no work. Has opinions about the salad.' },
            { figure: 'dough', title: 'The thief', text: 'Sixteen loukoumades are counted out. Fifteen arrive.' },
          ],
        },
      ],
    },
    {
      id: 'visit',
      label: 'The room (visit page)',
      description: 'Hours, the address and delivery areas come from your restaurant settings. These are the words and the picture around them.',
      fields: [
        { id: 'visit.title', kind: 'text', label: 'Heading', default: 'Come and sit down', maxLength: 44, required: true },
        { id: 'visit.body', kind: 'longText', label: 'Text', help: 'A few sentences about the room and pickup. Leave an empty line between paragraphs.', maxLength: 500, default: 'Eleven tables, paper on all of them. The grill is behind the counter, so sit near it in January and far from it in August.\n\nPickup orders wait on the shelf by the door. Say the name you ordered under.' },
        { id: 'visit.parking', kind: 'text', label: 'Getting here', help: 'Parking, transit or the nearest landmark.', default: 'Street parking after six. The bus stops across the road.', maxLength: 120 },
        { id: 'visit.image', kind: 'image', label: 'The room', help: 'Wide (16:9): the room, the counter or the front door.', minWidth: 1600, aspectRatio: 16 / 9, altRequired: true, default: photo('photos/room.jpg', 'A small dining room at noon: hard sun through the open door across a stone floor, paper-covered tables, a charcoal grill behind the counter', 2560, 1440) },
      ],
    },
    {
      id: 'footer',
      label: 'Footer',
      advanced: true,
      fields: [
        {
          id: 'footer.links', kind: 'list', label: 'Links', help: 'Up to five: email, phone, social pages. Each needs the words people see.', itemLabel: 'Link', max: 5,
          fields: [{ id: 'link', kind: 'link', label: 'Link', default: null, allow: ['https', 'mailto', 'tel'], required: true }],
          default: [{ link: { $t: 'link', href: 'mailto:hello@kylix.example', label: 'Email us' } }],
        },
        { id: 'footer.note', kind: 'text', label: 'Small print', help: 'A short line at the bottom of every page, like an allergy note.', default: 'Milk, wheat, fish, shellfish, sesame and walnuts are used in one small kitchen. Tell us about allergies before you order.', maxLength: 170 },
      ],
    },
  ],
});
