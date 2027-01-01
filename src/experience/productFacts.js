// What the product pages show about each bottle. Only facts read from the label
// or the product name are filled in. Fill `ingredients`, `abv` and `tastingNotes`
// when confirmed: empty fields are not shown.
const entry = (size, detail) => ({ size, detail, ingredients: [], abv: '', tastingNotes: '' })

export const PRODUCT_FACTS = {
  'old-town-indian-blended-malt-whisky': entry('750 ml', ['Blend', 'Malt']),
  'east-coast-premium-malt-whisky': entry('750 ml', ['Style', 'Malt']),
  'east-coast-xxx-rum': entry('750 ml', ['Style', 'XXX']),
  'east-coast-indian-blended-brandy': entry('750 ml', ['Base', 'Grape']),
  'wanted-999-vsop-brandy': entry('750 ml', ['Grade', 'VSOP']),
  'zipper-green-apple-vodka': entry('', ['Flavour', 'Green Apple']),
  'canacona-blast-berry-vodka': entry('', ['Flavour', 'Blast Berry']),
  'canacona-zimmy-pop-kiwi-vodka': entry('', ['Flavour', 'Kiwi']),
  'canacona-tangy-twist-orange-vodka': entry('', ['Flavour', 'Orange']),
  'zipper-orange-vodka': entry('750 ml', ['Flavour', 'Orange']),
  'zipper-lemon-lime-vodka': entry('', ['Flavour', 'Lemon Lime']),
  'zipper-lychee-vodka': entry('', ['Flavour', 'Lychee']),
}
