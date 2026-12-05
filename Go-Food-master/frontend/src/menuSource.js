// Real menu data source (layered, always works):
//  1. IndiaRestros — real Indian restaurant dishes (name, price, veg, restaurant).
//     No photos in its data, so each dish is paired with a real food photo.
//  2. free-food-menus-api — real dishes WITH their own photos (also the photo pool).
//  3. built-in menu — offline safety net.
// Returns the shape the UI expects: [ foodItems[], foodCategories[] ].

import { isVeg } from './foodUtils';
import { LOCAL_MENU } from './menuData';

const IR = 'https://indiarestros.com/api/v1';
const FM = 'https://free-food-menus-api-two.vercel.app';

const FM_MENUS = [
  ['pizzas', 'Pizzas'],
  ['burgers', 'Burgers'],
  ['fried-chicken', 'Fried Chicken'],
  ['sandwiches', 'Sandwiches'],
  ['bbqs', 'BBQ & Grills'],
  ['desserts', 'Desserts'],
  ['ice-cream', 'Ice Cream'],
  ['drinks', 'Drinks'],
];
const FM_NONVEG = ['burgers', 'fried-chicken', 'bbqs'];

async function fetchJSON(url, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

const toINR = (p) => {
  const n = Number(p);
  if (!n || n <= 0) return 149;
  return Math.min(999, Math.max(49, Math.round(n * 20)));
};
const titleCase = (s) => (s || 'Specials').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

// ---------- free-food-menus (photo-rich) ----------
async function loadFromFoodMenus() {
  const per = await Promise.all(
    FM_MENUS.map(async ([ep, label]) => {
      try {
        const arr = await fetchJSON(`${FM}/${ep}`);
        const items = (Array.isArray(arr) ? arr : []).slice(0, 12)
          .filter((m) => m && m.name && m.img)
          .map((m) => {
            const price = toINR(m.price);
            return {
              _id: `ffm_${ep}_${m.id}`,
              name: m.name,
              img: m.img,
              CategoryName: label,
              description: (m.dsc || '').slice(0, 90) || 'Chef’s special.',
              options: [{ Regular: price, Large: price + Math.round(price * 0.4) }],
              veg: FM_NONVEG.includes(ep) ? false : isVeg(m.name),
            };
          });
        return { label, items };
      } catch {
        return { label, items: [] };
      }
    })
  );
  const foodItems = [];
  const foodCats = [];
  per.forEach(({ label, items }, i) => {
    if (!items.length) return;
    foodCats.push({ _id: `fcat_${i}`, CategoryName: label });
    foodItems.push(...items);
  });
  if (!foodItems.length) throw new Error('no food-menus items');
  return [foodItems, foodCats];
}

// ---------- image pool + matcher (to give IndiaRestros dishes photos) ----------
function buildPool(items) {
  const p = {};
  (items || []).forEach((it) => { if (it.img) (p[it.CategoryName] = p[it.CategoryName] || []).push(it.img); });
  return p;
}
function guessCat(text) {
  const s = (text || '').toLowerCase();
  if (/pizza/.test(s)) return 'Pizzas';
  if (/burger/.test(s)) return 'Burgers';
  if (/sandwich|roll|wrap|sub|frankie/.test(s)) return 'Sandwiches';
  if (/ice ?cream|kulfi|gelato|falooda/.test(s)) return 'Ice Cream';
  if (/dessert|sweet|cake|gulab|jamun|halwa|rasmalai|brownie|pastry|jalebi|kheer|gajar/.test(s)) return 'Desserts';
  if (/drink|lassi|chai|tea|coffee|juice|shake|soda|mojito|beverage|water|cola/.test(s)) return 'Drinks';
  if (/bbq|tandoor|grill|tikka|kebab|seekh|roast/.test(s)) return 'BBQ & Grills';
  if (/chicken|wings|fried|nugget/.test(s)) return 'Fried Chicken';
  return 'BBQ & Grills';
}
function imagePicker(pool) {
  const idx = {};
  const nonEmpty = Object.keys(pool).filter((k) => pool[k] && pool[k].length);
  return (text) => {
    let cat = guessCat(text);
    if (!pool[cat] || !pool[cat].length) {
      if (!nonEmpty.length) return undefined;
      cat = nonEmpty[Math.floor(Math.random() * nonEmpty.length)];
    }
    const arr = pool[cat];
    const i = (idx[cat] || 0) % arr.length;
    idx[cat] = i + 1;
    return arr[i];
  };
}

// ---------- IndiaRestros (real Indian restaurant data) ----------
async function loadFromIndiaRestros(pool) {
  const j = await fetchJSON(`${IR}/dishes?city=hyderabad&limit=120`);
  const arr = Array.isArray(j) ? j : (j.dishes || j.data || j.results || j.items || []);
  if (!arr.length) throw new Error('no IndiaRestros dishes');
  const pick = imagePicker(pool);

  const bySection = {};
  arr.forEach((d) => {
    if (!d || !d.name) return;
    const sec = titleCase(d.section || 'Specials');
    (bySection[sec] = bySection[sec] || []).push(d);
  });

  const foodItems = [];
  const foodCats = [];
  Object.keys(bySection).slice(0, 8).forEach((sec, i) => {
    const items = bySection[sec].slice(0, 10).map((d, k) => {
      const price = Number(d.price) || 149;
      return {
        _id: `ir_${i}_${k}`,
        name: d.name,
        img: pick(`${sec} ${d.name}`),
        CategoryName: sec,
        description: (d.desc && d.desc.trim()) ? d.desc.slice(0, 90) : 'Restaurant special',
        restaurant: d.r_name || '',
        locality: d.locality || d.city || '',
        options: [{ Regular: price, Large: price + Math.round(price * 0.4) }],
        veg: typeof d.veg === 'boolean' ? d.veg : isVeg(d.name),
      };
    });
    if (items.length) {
      foodCats.push({ _id: `ircat_${i}`, CategoryName: sec });
      foodItems.push(...items);
    }
  });
  if (!foodItems.length) throw new Error('no IndiaRestros items');
  return [foodItems, foodCats];
}

export async function loadMenu() {
  // reliable photo-rich base (also the image pool + fallback)
  let base = null;
  try { base = await loadFromFoodMenus(); } catch (e) { console.warn('food-menus unavailable:', e); }
  const pool = buildPool(base ? base[0] : LOCAL_MENU[0]);

  // primary: real Indian restaurant dishes, photographed from the pool
  try {
    const ir = await loadFromIndiaRestros(pool);
    if (ir[0].length) {
      return base ? [[...ir[0], ...base[0]], [...ir[1], ...base[1]]] : ir;
    }
  } catch (e) {
    console.warn('IndiaRestros unavailable:', e);
  }

  if (base) return base;
  return LOCAL_MENU;
}
