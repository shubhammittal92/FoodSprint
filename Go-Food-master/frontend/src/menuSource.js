// IndiaRestros-powered data layer (restaurant-first, Swiggy/Zomato style):
//   loadRestaurants(city)       -> real restaurants in a city
//   loadRestaurantMenu(id,pool) -> that restaurant's menu, grouped by section
//   loadFoodMenus()             -> photo-rich dishes (used as the image pool + fallback)
// Dish photos come from the pool (IndiaRestros has no per-dish images).

import { isVeg } from './foodUtils';
import { LOCAL_MENU } from './menuData';

const IR = 'https://indiarestros.com/api/v1';
const FM = 'https://free-food-menus-api-two.vercel.app';

export const CITIES = [
  { slug: 'hyderabad', name: 'Hyderabad' },
  { slug: 'bengaluru', name: 'Bengaluru' },
  { slug: 'mumbai', name: 'Mumbai' },
  { slug: 'delhi', name: 'Delhi' },
  { slug: 'chennai', name: 'Chennai' },
];

const FM_MENUS = [
  ['pizzas', 'Pizzas'], ['burgers', 'Burgers'], ['fried-chicken', 'Fried Chicken'],
  ['sandwiches', 'Sandwiches'], ['bbqs', 'BBQ & Grills'], ['desserts', 'Desserts'],
  ['ice-cream', 'Ice Cream'], ['drinks', 'Drinks'],
];
const FM_NONVEG = ['burgers', 'fried-chicken', 'bbqs'];

async function fetchJSON(url, ms = 9000) {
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

// ---------- photo-rich dishes (pool + fallback menu) ----------
export async function loadFoodMenus() {
  const per = await Promise.all(
    FM_MENUS.map(async ([ep, label]) => {
      try {
        const arr = await fetchJSON(`${FM}/${ep}`);
        const items = (Array.isArray(arr) ? arr : []).slice(0, 12)
          .filter((m) => m && m.name && m.img)
          .map((m) => {
            const price = toINR(m.price);
            return {
              _id: `ffm_${ep}_${m.id}`, name: m.name, img: m.img, CategoryName: label,
              description: (m.dsc || '').slice(0, 90) || 'Chef’s special.',
              options: [{ Regular: price, Large: price + Math.round(price * 0.4) }],
              veg: FM_NONVEG.includes(ep) ? false : isVeg(m.name),
            };
          });
        return { label, items };
      } catch { return { label, items: [] }; }
    })
  );
  const foodItems = []; const foodCats = [];
  per.forEach(({ label, items }, i) => {
    if (!items.length) return;
    foodCats.push({ _id: `fcat_${i}`, CategoryName: label });
    foodItems.push(...items);
  });
  return [foodItems, foodCats];
}

// ---------- image pool + matcher ----------
export function buildPool(items) {
  const p = {};
  (items || []).forEach((it) => { if (it.img) (p[it.CategoryName] = p[it.CategoryName] || []).push(it.img); });
  return p;
}
function guessCat(text) {
  const s = (text || '').toLowerCase();
  if (/pizza/.test(s)) return 'Pizzas';
  if (/burger/.test(s)) return 'Burgers';
  if (/sandwich|roll|wrap|sub|frankie|bajji|sloppy/.test(s)) return 'Sandwiches';
  if (/ice ?cream|kulfi|gelato|falooda|custard/.test(s)) return 'Ice Cream';
  if (/dessert|sweet|cake|gulab|jamun|halwa|rasmalai|brownie|pastry|jalebi|kheer|gajar|cookie|donut|cheesecake/.test(s)) return 'Desserts';
  if (/drink|lassi|chai|tea|coffee|juice|shake|soda|mojito|beverage|water|cola|buttermilk|margarita/.test(s)) return 'Drinks';
  if (/bbq|tandoor|grill|tikka|kebab|seekh|roast|brisket|rib/.test(s)) return 'BBQ & Grills';
  if (/chicken|wings|fried|nugget|popcorn|finger/.test(s)) return 'Fried Chicken';
  return 'BBQ & Grills';
}
export function imagePicker(pool) {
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

// ---------- restaurants ----------
export async function loadRestaurants(city = 'hyderabad') {
  const j = await fetchJSON(`${IR}/restaurants?city=${encodeURIComponent(city)}&limit=40`);
  const arr = Array.isArray(j) ? j : (j.results || j.restaurants || j.data || []);
  const mapped = arr
    .filter((r) => r && r.name)
    .map((r) => ({
      id: r.id,
      name: r.name,
      cuisines: Array.isArray(r.cuisines) ? r.cuisines.slice(0, 4) : [],
      locality: r.locality || r.city || '',
      city: r.city || '',
      rating: r.rating_external && r.rating_external.value ? r.rating_external.value : null,
      ratingCount: r.rating_external && r.rating_external.count ? r.rating_external.count : null,
      costForTwo: r.cost_for_two || null,
      openNow: typeof r.open_now === 'boolean' ? r.open_now : null,
      menuItems: r.menu_items || 0,
    }));
  // restaurants with an actual menu first
  mapped.sort((a, b) => (b.menuItems || 0) - (a.menuItems || 0));
  if (!mapped.length) throw new Error('no restaurants');
  return mapped;
}

export async function loadRestaurantMenu(id, pool) {
  const j = await fetchJSON(`${IR}/restaurants/${encodeURIComponent(id)}/menu`);
  const sections = j.sections || [];
  const pick = imagePicker(pool || {});
  const foodItems = []; const foodCats = [];
  sections.slice(0, 12).forEach((sec, i) => {
    const label = titleCase(sec.name || 'Menu');
    const items = (sec.items || []).slice(0, 30)
      .filter((d) => d && d.name)
      .map((d, k) => {
        const price = Number(d.price) || 149;
        return {
          _id: `ir_${id}_${i}_${k}`,
          name: d.name,
          img: pick(`${label} ${d.name}`),
          CategoryName: label,
          description: (d.desc && d.desc.trim()) ? d.desc.slice(0, 100) : 'Restaurant special',
          options: [{ Regular: price }],
          veg: typeof d.veg === 'boolean' ? d.veg : isVeg(d.name),
        };
      });
    if (items.length) {
      foodCats.push({ _id: `irsec_${i}`, CategoryName: label });
      foodItems.push(...items);
    }
  });
  return [foodItems, foodCats];
}

export const FALLBACK_MENU = LOCAL_MENU;
