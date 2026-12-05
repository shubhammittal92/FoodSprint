// AI craving finder — turns "spicy north indian" into structured filters.
// Primary: Pollinations free, no-key text LLM (CORS-open).
// Fallback: a local keyword parser so the feature ALWAYS works.

const CUISINE_MAP = {
  'north indian': ['north-indian', 'mughlai', 'punjabi', 'tandoor', 'biryani'],
  'south indian': ['south-indian', 'andhra', 'dosa', 'idli', 'tamil'],
  mughlai: ['mughlai', 'kebab', 'biryani'],
  punjabi: ['punjabi', 'north-indian'],
  biryani: ['biryani'],
  chinese: ['chinese', 'indo-chinese', 'noodles'],
  italian: ['italian', 'pizza', 'pasta'],
  pizza: ['pizza', 'italian'],
  burger: ['burgers', 'american'],
  american: ['american', 'burgers'],
  dessert: ['desserts', 'bakery', 'ice-cream', 'sweets'],
  sweet: ['desserts', 'sweets', 'bakery', 'ice-cream'],
  'street food': ['street-food'],
  bbq: ['bbq', 'grill', 'tandoor'],
  seafood: ['seafood'],
  beverages: ['beverages', 'drinks'],
};

export function localParse(text) {
  const s = (text || '').toLowerCase();
  const cuisines = new Set();
  Object.keys(CUISINE_MAP).forEach((k) => {
    if (s.includes(k)) CUISINE_MAP[k].forEach((c) => cuisines.add(c));
  });
  let veg = null;
  if (/non[-\s]?veg|chicken|mutton|egg|meat|fish|prawn|lamb/.test(s)) veg = false;
  else if (/\bveg\b|vegetarian|paneer/.test(s)) veg = true;
  const spicy = /spicy|hot|chilli|chili|masala|tikka|peri/.test(s);
  const cheap = /cheap|budget|affordable|under|low/.test(s);
  const keywords = s.split(/[^a-z]+/).filter((w) => w.length > 2 &&
    !['want', 'eat', 'something', 'food', 'some', 'the', 'and', 'for', 'with'].includes(w));
  return { cuisines: [...cuisines], veg, spicy, cheap, keywords, query: text };
}

async function aiParse(text) {
  const prompt =
    `You are a food app filter. For the craving: "${text}", reply with ONLY compact JSON ` +
    `{"cuisines":[],"veg":true|false|null,"spicy":true|false,"cheap":true|false,"keywords":[]} ` +
    `using lowercase cuisine slugs like north-indian, south-indian, mughlai, biryani, chinese, ` +
    `italian, pizza, burgers, desserts, street-food, bbq. No prose.`;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, { signal: ctrl.signal });
    const txt = await r.text();
    const m = txt.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('no json');
    const j = JSON.parse(m[0]);
    const base = localParse(text);
    return {
      cuisines: Array.isArray(j.cuisines) && j.cuisines.length ? j.cuisines.map((x) => String(x).toLowerCase()) : base.cuisines,
      veg: typeof j.veg === 'boolean' ? j.veg : base.veg,
      spicy: typeof j.spicy === 'boolean' ? j.spicy : base.spicy,
      cheap: typeof j.cheap === 'boolean' ? j.cheap : base.cheap,
      keywords: Array.isArray(j.keywords) && j.keywords.length ? j.keywords.map((x) => String(x).toLowerCase()) : base.keywords,
      query: text,
      ai: true,
    };
  } finally {
    clearTimeout(t);
  }
}

export async function interpretCraving(text) {
  try { return await aiParse(text); }
  catch { return { ...localParse(text), ai: false }; }
}

// Does a restaurant match the parsed craving? (cuisine match, else keyword match)
export function restaurantMatches(r, f) {
  const cz = (r.cuisines || []).map((c) => c.toLowerCase());
  const hay = (cz.join(' ') + ' ' + r.name).toLowerCase();
  if (f.cuisines && f.cuisines.length) {
    if (f.cuisines.some((c) => cz.some((x) => x.includes(c) || c.includes(x)))) return true;
  }
  if (f.keywords && f.keywords.length) {
    if (f.keywords.some((k) => hay.includes(k))) return true;
  }
  return false;
}
