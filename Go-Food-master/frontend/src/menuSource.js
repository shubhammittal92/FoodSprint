// Real menu data source.
// Primary: TheMealDB (free, no key, CORS-open) — real dish names, photos, categories.
// Fallback: the project's own MongoDB-backed /foodData endpoint.
// Both return the shape the UI expects: [ foodItems[], foodCategories[] ].

import { isVeg } from './foodUtils';
import { LOCAL_MENU } from './menuData';

const MEALDB = 'https://www.themealdb.com/api/json/v1/1';

// fetch with a hard timeout so a slow/blocked host can never hang the UI.
async function fetchJSON(url, ms = 6000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

// Curated, delivery-friendly order. Only those actually present are used.
const PREFERRED = ['Starter', 'Chicken', 'Seafood', 'Pasta', 'Beef', 'Vegetarian', 'Side', 'Dessert', 'Breakfast', 'Lamb'];
const NON_VEG_CATS = ['Beef', 'Chicken', 'Lamb', 'Pork', 'Seafood', 'Goat'];

// Stable price derived from the meal id so it never changes between loads.
function priceFor(idMeal) {
  const n = parseInt(idMeal, 10) || 0;
  const base = 119 + (n % 24) * 10; // ~₹119–349
  return { Regular: base, Large: base + 70, Family: base + 140 };
}

async function loadFromMealDb() {
  const catJson = await fetchJSON(`${MEALDB}/categories.php`);
  const available = (catJson.categories || []).map((c) => c.strCategory);
  const chosen = PREFERRED.filter((c) => available.includes(c)).slice(0, 8);
  if (chosen.length === 0) throw new Error('no categories');

  const perCat = await Promise.all(
    chosen.map(async (cat) => {
      const j = await fetchJSON(`${MEALDB}/filter.php?c=${encodeURIComponent(cat)}`);
      const meals = (j.meals || []).slice(0, 10).map((m) => ({
        _id: `mdb_${m.idMeal}`,
        name: m.strMeal,
        img: m.strMealThumb,
        CategoryName: cat,
        description: `Freshly prepared ${cat.toLowerCase()} — chef's special.`,
        options: [priceFor(m.idMeal)],
        veg: !NON_VEG_CATS.includes(cat) && isVeg(m.strMeal),
      }));
      return { cat, meals };
    })
  );

  const foodItems = [];
  const foodCats = [];
  perCat.forEach(({ cat, meals }, i) => {
    if (meals.length === 0) return;
    foodCats.push({ _id: `cat_${i}`, CategoryName: cat });
    foodItems.push(...meals);
  });
  if (foodItems.length === 0) throw new Error('no meals');
  return [foodItems, foodCats];
}

export async function loadMenu() {
  try {
    const real = await loadFromMealDb();
    if (real[0].length) return real;
  } catch (e) {
    console.warn('TheMealDB unavailable, using built-in menu:', e);
  }
  return LOCAL_MENU; // instant, always works
}

// Dynamic, live search across the ENTIRE TheMealDB database (not just loaded categories).
// Throws on failure so the caller can fall back to local filtering.
export async function searchMenu(query) {
  const q = (query || '').trim();
  if (!q) return [];
  const j = await fetchJSON(`${MEALDB}/search.php?s=${encodeURIComponent(q)}`);
  return (j.meals || []).map((m) => {
    const cat = m.strCategory || 'Dish';
    const area = m.strArea && m.strArea !== 'Unknown' ? `${m.strArea} • ` : '';
    return {
      _id: `mdb_${m.idMeal}`,
      name: m.strMeal,
      img: m.strMealThumb,
      CategoryName: cat,
      description: `${area}${cat}`,
      options: [priceFor(m.idMeal)],
      veg: !NON_VEG_CATS.includes(cat) && isVeg(m.strMeal),
    };
  });
}
