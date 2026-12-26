// Every word on the projects page, the list of all regions, and the labels all pages share.
// The page of one region has its words in regions/<slug>.mjs.
//
// todo('...')   a text that is still to come. It shows with a dotted underline.
// showMarks     set it to false to hide those underlines for a presentation.
import jambi from './regions/jambi.mjs';

export const showMarks = true;
const todo = (text) => ({ todo: text });

export const site = {
  // The founding hadith, exactly as supplied. Do not edit or re-type it. The home page carries another translation (src/lib/tpi-brand.ts).
  founding: {
    says: ['The Prophet Muhammad ', 'ﷺ', ' said:'],
    text: '“If the Final Hour comes while one of you has a sapling in his hand, and he is able to plant it before the Hour comes, then let him plant it.”',
    source: 'Musnad Ahmad',
  },
  // Exactly as supplied. Do not edit or re-type it.
  hadith: {
    before: 'Allah\'s Messenger (', honorific: 'ﷺ', after: ') said, “There is none amongst the Muslims who plants a tree or sows seeds, and then a bird, or a person or an animal eats from it, but is regarded as a charitable gift for him.”',
    source: 'Sahih al-Bukhari, 2320',
  },
};

// The same menu as on the home page. Its texts are in src/lib/tpi-brand.ts: change both together.
export const menu = [
  { label: 'How it works', href: '/#how' },
  { label: 'Where it grows', href: '/#where' },
  { label: 'Platform', href: '/#platform' },
  { label: 'Projects', href: '/projects/' },
];

/* ---------- Page A: all projects ----------
   One entry per region: its photo (public/projects/assets/cards), name, place and one short sentence.
   "view" is what the pages of the other regions show of it under "Other projects" ("card: true"). */
export const countries = [
  {
    slug: 'morocco', name: 'Morocco',
    view: 'A large palm grove in the Draa valley, Morocco, between an old village of red earth and mountains in soft evening light',
    regions: [
      // The first project in Morocco: fruit trees for rural communes in this region
      { photo: 'dates', intro: 'Fruit trees for families in 21 rural communes.', view: { name: 'Guelmim-Oued Noun', alt: 'Large bunches of green dates hang from a palm near Errachidia, Morocco' } },
      { photo: 'valley', intro: 'Trees that hold the soil along a mountain river.', view: { photo: 'valley', line: 'Green valley under snow peaks', alt: 'A green valley with a river near Asni, Morocco, with snow peaks of the High Atlas behind the hills', card: true } },
      { photo: 'olives', intro: 'Olive trees that give oil, shade and an income.', view: { alt: 'An olive grove in Azilal, Morocco: old trees with silver leaves, and green grass under them' } },
      { photo: 'hills', intro: 'Roots that keep the earth on steep fields.', view: { photo: 'hills', line: 'Red hills and terraced fields', alt: 'Red hills with small terraced fields in the Atlas mountains, Morocco', card: true } },
      { photo: 'argan', intro: 'Argan trees that live where little else grows.', view: { alt: 'Two argan trees on dry red ground near Taroudannt, Morocco, under a blue sky' } },
      { photo: 'palms', intro: 'Palm groves that feed a village.', view: {} },
    ],
  },
  {
    slug: 'indonesia', name: 'Indonesia',
    view: 'Green hills in West Java, Indonesia, with trees and tea fields, as the sun comes up behind the ridge',
    regions: [
      { slug: 'jambi', photo: 'jambi', place: 'Meribung', intro: 'New trees, planted with the families who live here.', view: { name: 'Jambi', photo: 'jambi', line: 'Meribung, green fields under misty hills', alt: 'Meribung in Jambi, Indonesia, seen from above: red roofs and a winding road between green fields, under hills in the mist', card: true } },
      { photo: 'bengkulu', place: 'Cinta Makmur', intro: 'New trees go into the ground beside the forest.', view: { name: 'Bengkulu', photo: 'bengkulu', line: 'Cinta Makmur, planting beside the forest', alt: 'A man digs a hole for a tree in Cinta Makmur, Bengkulu, Indonesia. In front of him waits the sapling with its roots in earth', card: true } },
      { photo: 'nursery-rows', intro: 'Young trees in a nursery, before they are planted.', view: { alt: 'Rows of young trees with bright green leaves in a nursery on Sumatra, Indonesia' } },
    ],
  },
];

export const projects = {
  title: 'Projects | Then Plant It',
  description: 'Where Then Plant It plants trees: Morocco and Indonesia, region by region.',
  heading: ['Where', 'we plant'],
  intro: 'We start in two countries, Morocco and Indonesia. Choose a region and see the place your tree will grow.',
  list: 'Our projects',
  // The photo of the opening. The two countries stand on it, on glass
  photo: { file: 'open-walk', alt: 'Four people walk in a line to the field beside the forest in Bengkulu, Indonesia, with young trees in baskets on their backs', w: 1800, h: 840 },
  lands: { morocco: { photo: 'argan', line: 'Six regions, starting with fruit trees' }, indonesia: { photo: 'open-leaf', line: 'Three regions on the island of Sumatra' } },
  // The end of the page: the goal, over the village of Meribung from the air
  million: {
    heading: ['One', 'million trees'], photo: 'carpet', alt: 'Hundreds of young trees in a nursery, seen from above',
    cards: [{ label: 'Our goal', value: '1,000,000', unit: 'trees' }, { label: 'Planted so far', value: '0', unit: 'The first can be yours' }],
    record: { title: 'Follow your tree', text: 'Every tree gets a photo, its exact location and its planting date.', photo: 'record', alt: 'A newly planted young tree with bright green leaves in an open field, with the edge of the forest behind it' },
  },
  note: 'Sample page. The photos of Morocco and the texts of regions without a name are placeholders.',
  // Photos by others that ask for their names
  credits: [
    { what: 'Argan trees', by: 'Tom Field', href: 'https://www.inaturalist.org/observations/281357995' },
    { what: 'Date palm', by: 'Luis G Restrepo', href: 'https://www.inaturalist.org/observations/279370547' },
  ],
};

/* ---------- Page B: the pages of single regions ----------
   country/slug, with the slugs from the list above. All "Plant a tree" links lead to the first one. */
export const pages = { 'indonesia/jambi': jambi };

/* ---------- the home page and every other page that is not open yet ---------- */
export const soon = {
  title: 'Coming soon | Then Plant It', description: 'This page is coming soon. Until then, see where Then Plant It plants trees.',
  heading: 'Coming soon', line: 'This page is still growing. Until then, see where we plant.', button: 'See our projects',
};

/* ---------- labels, buttons and messages ---------- */
export const ui = {
  skip: 'Skip to content', home: 'Then Plant It, home', mainNav: 'Main', menu: 'Menu', plantTree: 'Plant a tree',
  regions: 'regions', otherProjects: 'Browse other projects', allProjects: 'All projects', soon: 'Coming soon', othersSoon: 'The pages of the other regions follow soon.', youAreHere: 'You are here', openMaps: 'Open in Google Maps', howWeWork: 'How we work here',
  pause: 'Pause the film', where: 'Where it is', plantingArea: 'Planting area', mapOf: 'Map of {country}. The region of {region} is filled in, and the planting areas are marked',
  priceRow: 'Price', seasonRow: 'Planting window', toCome: todo('To come'), choose: 'Choose', chosen: 'Chosen', yourName: 'From',
  species: 'Which tree', howMany: 'How many', fewer: 'One tree fewer', more: 'One tree more',
  who: 'Who are they for?', forMe: 'For me', asGift: 'As a gift', theirName: 'Their name', message: 'A short message', optional: '(optional)', sampleOnly: 'Sample only: nothing is sent and nothing is charged. Later, the cart leads on to the web app, where people pay.', later: 'Names, prices and planting windows will follow.',
  gallery: 'Photos', enlarge: 'Enlarge:', previous: 'Previous photo', next: 'Next photo', close: 'Close',
  noteWithoutMarks: 'Sample page.', sources: 'Sources and photo credits', edited: 'The wildlife photos were cropped and made a little brighter.', photoBy: 'Photo: {name}', photosBy: 'Photos:',
  // Used by the page script. {words} in braces are filled in.
  script: {
    one: 'tree', many: 'trees', tree: '{n} tree', trees: '{n} trees', inCart: '{trees} in your cart', add: 'Add {trees} to cart',
    needName: 'Who is it for? Please enter a name.', added: '{trees} added to your cart.', addedGift: '{trees} added to your cart, as a gift for {name}.',
    pause: 'Pause the film', play: 'Play the film', photo: '{n} of {total}',
  },
};
