// Every word, number and photo on the project pages.
//
// todo('...')     a text that is still to come. It shows with a dotted underline.
// showMarks       set it to false to hide the underlines and the small labels ("Stand-in", "Photo to come") for a presentation.
// standIn: false  add this to a photo once it is the real one, and its "Stand-in" label goes away.
// focus           which part of a photo to keep when it is cropped, across then down: '50% 20%'.
// question('...') an open question. It shows only while showMarks is true.
//
// `npm run dev` and `npm run build` pick up changes when they start. While the site is running: npm run projects

export const showMarks = true;
const todo = (text) => ({ todo: text });
const question = (text) => ({ todo: text, marksOnly: true });
const photo = (file, alt, caption, extra = {}) => ({ file, alt, caption, standIn: true, ...extra });

export const site = {
  // Still open: one goal for both countries, or one for each.
  goal: { first: ['It starts', 'with one.'], label: 'Our goal', value: 1000000, unit: 'trees' },
  // The founding hadith, exactly as supplied. Do not edit or re-type it. The home page carries another translation (src/lib/tpi-brand.ts).
  founding: {
    says: ['The Prophet Muhammad ', 'ﷺ', ' said:'],
    before: '“If the Final Hour comes while one of you has a sapling in his hand, and he is able to plant it before the Hour comes, ',
    then: 'then', middle: ' let him ', plant: 'plant it', after: '.”',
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
   "view" is what the projects page shows of a region: its photo, one short line (up to 70 letters) and, once it is known, its real name.
   The photo files are assets/opening/<country>-<photo>.webp and the same with -phone. The first region of a country has the country's opening picture.
   Their measurements are in data/views.json. A region with a page of its own (see "pages") becomes a link to it. */
const waiting = (n, look) => ({ name: todo(`Region 0${n}`), line: todo('Nearest town or district, then one sentence about the place'), look });

export const countries = [
  {
    slug: 'morocco', name: 'Morocco',
    view: 'A large palm grove in the Draa valley, Morocco, between an old village of red earth and mountains in soft evening light',
    regions: [
      { ...waiting(1, { from: 'soil', to: 'sand', ground: 'sand' }), view: { line: 'Palm grove and old village' } },
      { ...waiting(2, { from: 'soil', to: 'sky', ground: 'sky' }), view: { photo: 'valley', line: 'Green valley under snow peaks', alt: 'A green valley with a river near Asni, Morocco, with snow peaks of the High Atlas behind the hills' } },
      { ...waiting(3, { from: 'olive', to: 'sand', ground: 'olive' }), view: { photo: 'lake', line: 'Blue lake among the fields', alt: 'A blue lake near Taounate, Morocco, between low mountains, fields and trees' } },
      { ...waiting(4, { from: 'sand', to: 'soil', ground: 'soil' }), view: { photo: 'hills', line: 'Red hills and terraced fields', alt: 'Red hills with small terraced fields in the Atlas mountains, Morocco' } },
      { ...waiting(5, { from: 'water', to: 'sky', ground: 'sky' }), view: { photo: 'peaks', line: 'Snow peaks above green terraces', alt: 'Snow peaks of the Atlas mountains above green terraces and trees near Tachdirt, Morocco' } },
      { ...waiting(6, { from: 'soil', to: 'olive', ground: 'sand' }), view: { photo: 'bay', line: 'Bay on the Atlantic coast', alt: 'The bay of Imsouane, Morocco, seen from above: blue sea, a long beach and a small white and red town' } },
    ],
  },
  {
    slug: 'indonesia', name: 'Indonesia',
    view: 'Green hills in West Java, Indonesia, with trees and tea fields, as the sun comes up behind the ridge',
    regions: [
      { ...waiting(1), slug: 'region-01', photo: photo('river', 'Aerial view of a river winding through mangrove forest'), view: { line: 'Tea hills at sunrise' } },
      { ...waiting(2), slug: 'region-02', photo: photo('mangrove', 'A single mangrove tree standing in shallow sea'), view: { name: 'Jambi', photo: 'jambi', line: 'Meribung, green fields under misty hills', alt: 'Meribung in Jambi, Indonesia, seen from above: red roofs and a winding road between green fields, under hills in the mist' } },
      { ...waiting(3), slug: 'region-03', photo: photo('terraces-tall', 'Green terraced fields and a small village below wooded hills'), view: { name: 'Bengkulu', photo: 'bengkulu', line: 'Cinta Makmur, planting beside the forest', alt: 'A man digs a hole for a tree in Cinta Makmur, Bengkulu, Indonesia. In front of him waits the sapling with its roots in earth' } },
    ],
  },
];

export const projects = {
  title: 'Projects | Then Plant It',
  description: 'Where Then Plant It plants trees: Morocco and Indonesia, region by region.',
  heading: 'Where we plant',
  handsAlt: 'Two hands hold out a young tree with earth around its roots',
  walkAlt: 'Four people walk home in a row past young trees, with baskets and seedlings on their backs, in Bengkulu, Indonesia',
  note: 'Sample page. Regions that have no name yet show a placeholder photo.',
};

/* ---------- Page B: one entry per region ----------
   The key is country/region, with the slugs from the list above. A new entry makes a new page,
   turns that region's card into a link and offers it under "Other projects". No new code is needed. */
export const pages = {
  'indonesia/region-01': {
    title: 'Region 01, Indonesia | Then Plant It',
    description: 'Sample project page: one planting region in Indonesia.',
    intro: todo('One or two lines about this region and why trees matter here.'),
    hero: photo('hero', 'Aerial view of a river winding through dense mangrove forest', '', { phone: 'hero-phone' }),
    facts: [
      { icon: 'globe', label: 'Where', text: todo('Name of the region and the nearest town') },
      { icon: 'electric', label: 'Main threats', text: todo('The two or three things this land is up against') },
      { icon: 'sapling', label: 'Trees', text: todo('The species planted here, and the number of trees once planting starts') },
      { icon: 'heart', label: 'Beneficiaries', text: todo('Who gains from these trees, and how') },
    ],
    mapCard: { icon: 'terrain', label: 'On the map', text: todo('Region 01 and its planting areas, shown at example positions') },
    context: {
      heading: 'Why we plant here',
      lead: todo('Two or three sentences about this place: what grows here, what has changed, and why trees are needed now.'),
      more: todo('A longer text can follow here, with the history of the land and what the community told the local partner.'),
      photo: photo('seedling', 'A hand holding up a young mangrove seedling in front of a newly planted shore', 'A mangrove seedling, ready to plant'),
    },
    wide: photo('terraces', 'Green terraced fields, banana plants and a small village below wooded hills', 'Terraced fields in West Java'),
    figures: {
      heading: 'The Million Tree campaign',
      goal: { label: 'Our goal', value: 1000000, text: 'trees', note: question('One goal for both countries, or one for each: to be confirmed') },
      photo: photo('lake', 'A river between wooded shores, seen from the air in low, warm light', '', { phone: 'lake-phone' }),
      lead: 'What we will count in this region',
      // A real figure needs its date:  { label: 'Trees planted', value: 12500, asOf: 'March 2027' }
      // Names instead of a number:     { label: 'Areas covered', list: ['First village', 'Second village'] }
      // Until then, the note says what will stand here.
      items: [
        { label: 'Trees planted', note: 'The count starts with the first planting.' },
        { label: 'Families supported', note: todo('How many, and who counts them') },
        { label: 'Active projects', note: todo('Number of projects in this region') },
        { label: 'Areas covered', note: todo('Names of the villages or districts') },
      ],
    },
    chapters: {
      heading: 'How we work here',
      // About 45 words fit each chapter. With more, the section shows as plain cards instead of the moving scene.
      items: [
        { title: 'Our approach', text: todo('How the trees are chosen, raised and planted, and who does the work. Two to four lines.'), photo: photo('hands', 'Gloved hands firming the soil around a young tree', 'Planting by hand') },
        { title: 'Social impact', text: todo('What changes for families: income, food, shade, skills. Two to four lines.'), photo: photo('family', 'A mother in a straw hat and her daughter walking between fruit trees with a full basket, seen from behind', 'Bringing in the harvest') },
        { title: 'Environmental impact', text: todo('What changes for the land: soil, water, shelter for wildlife. Two to four lines.'), photo: photo('mangroves', 'Two young mangrove trees on arching roots in still water, hills behind', 'Young mangroves in shallow water') },
      ],
    },
    // Set standIn to false with the real quote: the label goes away and quotation marks are added.
    quote: {
      standIn: true,
      text: 'A few sentences from the local partner, in their own words: what this land was like before, what has changed, and what the trees mean to the people who live beside them.',
      by: todo('Name, title, organization'),
    },
    film: { heading: 'The people and the region', title: 'Film to follow', text: todo('A short film with the people who live and plant here') },
    hadithPhoto: photo('bird', 'A robin on a branch, pulling a cherry from the tree', todo('A bird or an animal of this region, eating from a tree'), { focus: '40% 58%' }),
    gallery: {
      heading: 'Life around the trees',
      lead: todo('One line about what these photos show'),
      // Seven photos fill the wall.
      // The first one opens full screen and settles into the wall. The order here is the order on the page.
      photos: [
        photo('forest', 'Rainforest canopy from the air, one tree in pale yellow leaf', 'Rainforest canopy', { phone: 'forest-phone' }),
        photo('seedling', 'A hand holding up a young mangrove seedling', 'A mangrove seedling', { focus: '50% 10%' }),
        photo('family', 'A mother and her daughter walking between fruit trees, seen from behind', 'Bringing in the harvest'),
        photo('mangrove', 'A single mangrove tree standing in shallow sea', 'A mangrove in shallow water'),
        photo('terraces-tall', 'Green terraced fields and a small village below wooded hills', 'Terraced fields in West Java'),
        photo('mangroves', 'Two young mangrove trees in still water', 'Young mangroves'),
        photo('hands', 'Gloved hands firming the soil around a young tree', 'Planting by hand'),
      ],
      wildlife: todo('Photos of birds, animals and insects found in this region'),
    },
    map: {
      heading: 'Where the trees go',
      steps: [
        { name: 'Country', text: 'Indonesia, islands on both sides of the equator.' },
        { name: 'Region', text: todo('Region 01, shown at an example position until its boundary arrives.') },
        { name: 'Planting areas', text: todo('Each planting area will carry its own name and coordinates.') },
      ],
      // Example only: which province is lit, and where the planting areas sit (longitude, latitude).
      // Set example to false once these are the real ones, and the "Example position" labels go away.
      example: true,
      province: 'Jambi',
      areas: [{ name: 'Example area 1', at: [101.75, -1.95] }, { name: 'Example area 2', at: [102.75, -1.35] }, { name: 'Example area 3', at: [103.85, -1.6] }],
    },
    plant: {
      heading: 'Plant trees here',
      lead: 'Choose a species, how many, and who they are for.',
      currency: null, // for example 'USD'. Needed as soon as a species has a price.
      maxInPlot: 60,
      // price: a number per tree. season: for example 'November to January'.
      species: [
        { name: todo('Species 01'), price: null, season: null, icon: 'sapling' },
        { name: todo('Species 02'), price: null, season: null, icon: 'leaf' },
        { name: todo('Species 03'), price: null, season: null, icon: 'roots' },
      ],
    },
  },
};

/* ---------- labels, buttons and messages ---------- */
export const ui = {
  skip: 'Skip to content', home: 'Then Plant It, home', mainNav: 'Main', projects: 'Projects', plantTree: 'Plant a tree', plantHere: 'Plant trees here', shortcut: 'Shortcut to the form',
  regions: 'regions', breadcrumb: 'Breadcrumb', otherProjects: 'Other projects', allProjects: 'All projects', soon: 'Page coming soon', readMore: 'Read more',
  standIn: 'Stand-in', photoToCome: 'Photo to come', quoteToCome: 'Quote to come', example: 'Example position',
  asOf: 'as of',
  species: 'Species', price: '{price} per tree', priceToCome: todo('Price per tree to come'), season: 'Planting window: {season}', seasonToCome: todo('Planting window to come'), howMany: 'How many trees', fewer: 'One tree fewer', more: 'One tree more',
  who: 'Who are they for?', forMe: 'For me', asGift: 'As a gift', giftOnly: 'Only for a gift:', theirName: 'Their name', yourName: 'Your name', optional: '(optional)', message: 'A short message', messageOptional: '(optional, up to 200 characters)',
  order: 'Your order', total: 'Total', totalToCome: todo('Once prices are set'), addToCart: 'Add to cart', sampleOnly: 'Sample only: nothing is sent and nothing is charged.',
  gallery: 'Photo gallery', enlarge: 'Enlarge:', previous: 'Previous photo', next: 'Next photo', close: 'Close',
  noteWithMarks: 'Sample page. Photos marked “Stand-in” are placeholders. Text with a dotted line under it is waiting for the final words.',
  noteWithoutMarks: 'Sample page. The photos are placeholders.',
  // Used by the page script. {words} in braces are filled in.
  script: {
    tree: '{n} tree', trees: '{n} trees', inCart: '{trees} in your cart',
    choose: '{trees}. Choose a species to continue.', chosen: '{trees} of {species}.', plotFirst: 'The plot shows the first {max}.',
    addFromBar: 'Add {trees} to cart', needSpecies: 'Choose a species first.', needName: 'Enter the name of the person this gift is for.',
    added: '{trees} of {species} added to your cart.', addedGift: '{trees} of {species} added to your cart, as a gift for {name}.',
    photo: '{n} of {total}',
  },
};
