// Lightweight heuristics over the menu data (which has no veg flag or numeric price field).

const NON_VEG = [
  'chicken', 'mutton', 'fish', 'prawn', 'egg', 'lamb', 'meat', 'keema',
  'beef', 'pork', 'tangdi', 'seekh', 'kebab', 'kabab', 'tikka'
];

// Infer whether a dish is vegetarian from its name. Defaults to veg.
export function isVeg(name = '') {
  const n = name.toLowerCase();
  return !NON_VEG.some((w) => n.includes(w));
}

// options is an object like { regular: "100", medium: "200", large: "300" }.
// Returns the cheapest numeric price and its size key.
export function minPrice(options = {}) {
  const entries = Object.entries(options)
    .map(([size, p]) => [size, parseInt(p, 10)])
    .filter(([, p]) => !Number.isNaN(p));
  if (entries.length === 0) return { size: '', price: 0 };
  entries.sort((a, b) => a[1] - b[1]);
  return { size: entries[0][0], price: entries[0][1] };
}
