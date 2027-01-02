// Every bottle rebuilt in 3D from its cut-out photo. Zones are fractions of the
// bottle's height, measured from the top of each photo.
const AMBER = { color: '#6e2804', glow: '#3d1101', rim: [0.36, 0.13, 0.006], surface: [0.42, 0.16, 0.015], stream: '#c4640c', lid: '#5c0d14' }

const bottle = (file, slug, brand, product, zones, extra = {}) => ({
  photo: `/bottles/${file}.webp`,
  slug,
  brand,
  product,
  zones: { liquid: [0.275, 0.958], ...zones },
  wrap: 2.2,
  ...AMBER,
  ...extra,
})

export const BOTTLES = [
  bottle('old-town', 'old-town-indian-blended-malt-whisky', 'Old Town', 'Indian Blended Malt Whisky', {
    cap: [0, 0.078],
    seal: [0.078, 0.232],
    label: [0.527, 0.918],
  }),
  bottle(
    'east-coast-premium-malt-whisky',
    'east-coast-premium-malt-whisky',
    'East Coast',
    'Premium Malt Whisky',
    { cap: [0, 0.072], seal: [0.072, 0.236], label: [0.522, 0.91] },
    { lid: '#3aa9bd' }
  ),
  bottle(
    'east-coast-xxx-rum',
    'east-coast-xxx-rum',
    'East Coast',
    'XXX Rum',
    { cap: [0, 0.07], seal: [0.07, 0.238], label: [0.508, 0.896] },
    { color: '#3c0b02', glow: '#1f0400', rim: [0.17, 0.028, 0.004], surface: [0.24, 0.05, 0.008], stream: '#8c2a06', lid: '#4d2616' }
  ),
  bottle(
    'east-coast-indian-blended-brandy',
    'east-coast-indian-blended-brandy',
    'East Coast',
    'Indian Blended Brandy',
    { cap: [0, 0.066], seal: [0.066, 0.237], label: [0.546, 0.936] },
    { lid: '#e9e4d8' }
  ),
  bottle(
    'wanted-999-vsop-brandy',
    'wanted-999-vsop-brandy',
    'Wanted 999',
    'VSOP Brandy',
    { cap: [0, 0.062], seal: [0.062, 0.232], label: [0.572, 0.866], medal: [0.408, 0.532], liquid: [0.275, 0.935] },
    { lid: '#0b0b0b' }
  ),
  bottle(
    'zipper-orange-vodka',
    'zipper-orange-vodka',
    'Zipper',
    'Orange Vodka',
    { cap: [0, 0.064], seal: [0.064, 0.19], label: [0.33, 0.93], liquid: [0.235, 0.968] },
    { color: '#dfe8ea', glow: '#7d898c', rim: [0.18, 0.2, 0.2], surface: [0.8, 0.85, 0.86], stream: '#f2f6f7', lid: '#f1f1f1', clear: true }
  ),
]

const ZIPPER = { cap: [0, 0.064], seal: [0.064, 0.19], label: [0.33, 0.93], liquid: [0.235, 0.968] }
const CLEAR = { color: '#dfe8ea', glow: '#7d898c', rim: [0.18, 0.2, 0.2], surface: [0.8, 0.85, 0.86], lid: '#f1f1f1', clear: true }
const CANACONA = { cap: [0, 0.085], seal: [0.085, 0.232], label: [0.44, 0.972], liquid: [0.19, 0.972] }
// A flat, bright liquid for the coloured vodkas.
const tint = (color, glow, lid) => ({ color, glow, rim: [0.08, 0.06, 0.03], surface: [0.6, 0.5, 0.3], lid })

// The rest of the range. The paging selector keeps to the six above.
const MORE = [
  bottle('zipper-green-apple-vodka', 'zipper-green-apple-vodka', 'Zipper', 'Green Apple Vodka', ZIPPER, CLEAR),
  bottle('zipper-lemon-lime-vodka', 'zipper-lemon-lime-vodka', 'Zipper', 'Lemon Lime Vodka', ZIPPER, CLEAR),
  bottle('zipper-lychee-vodka', 'zipper-lychee-vodka', 'Zipper', 'Lychee Vodka', { ...ZIPPER, label: [0.35, 0.93] }, CLEAR),
  bottle('canacona-blast-berry-vodka', 'canacona-blast-berry-vodka', 'Canacona', 'Blast Berry Vodka', CANACONA, tint('#d8434f', '#6a1019', '#c22c38')),
  bottle('canacona-zimmy-pop-kiwi-vodka', 'canacona-zimmy-pop-kiwi-vodka', 'Canacona', 'Zimmy Pop Kiwi Vodka', CANACONA, tint('#8fb31c', '#3c5204', '#8dad2a')),
  bottle('canacona-tangy-twist-orange-vodka', 'canacona-tangy-twist-orange-vodka', 'Canacona', 'Tangy Twist Orange Vodka', CANACONA, tint('#e58a2e', '#6b3305', '#d8702a')),
]

export const findBottle = (slug) => [...BOTTLES, ...MORE].find((item) => item.slug === slug)

// Card and product page colours, taken from each bottle's own label.
const COLOURS = {
  'old-town-indian-blended-malt-whisky': ['#7a1322', '#f3d9a4'],
  'east-coast-premium-malt-whisky': ['#2b8299', '#fdf3dc'],
  'east-coast-xxx-rum': ['#42200f', '#eeab62'],
  'east-coast-indian-blended-brandy': ['#eee3ca', '#6d1530'],
  'wanted-999-vsop-brandy': ['#c4201a', '#ffd88a'],
  'zipper-green-apple-vodka': ['#8cbd3c', '#17340a'],
  'canacona-blast-berry-vodka': ['#9c1f52', '#ffd3de'],
  'canacona-zimmy-pop-kiwi-vodka': ['#3c691c', '#d9f26b'],
  'canacona-tangy-twist-orange-vodka': ['#e9542e', '#fff3e0'],
  'zipper-orange-vodka': ['#f59a1e', '#4a1c00'],
  'zipper-lemon-lime-vodka': ['#ffd41f', '#425200'],
  'zipper-lychee-vodka': ['#f2b6c1', '#a30d1f'],
}

export const cardColours = (slug) => {
  const [bg, ink] = COLOURS[slug] ?? ['#e9542e', '#030303']
  return { bg, ink }
}

// The card thumbnail is named after the file in the product's original photo.
export const thumb = (product) => {
  const file = product.slug === 'old-town-indian-blended-malt-whisky' ? product.slug : product.image.split('/').pop().replace(/\.\w+$/, '')
  return `/experience/thumbs/${file}.webp`
}
