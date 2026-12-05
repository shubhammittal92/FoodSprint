// Real menu data source.
// Primary: TheMealDB (free, no key, CORS-open) — real dish names, photos, categories.
// Fallback: the project's own MongoDB-backed /foodData endpoint.
// Both return the shape the UI expects: [ foodItems[], foodCategories[] ].

import { API_BASE } from './api';
import { isVeg } from './foodUtils';

const MEALDB = 'https://www.themealdb.com/api/json/v1/1';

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
  const catRes = await fetch(`${MEALDB}/categories.php`);
  const catJson = await catRes.json();
  const available = (catJson.categories || []).map((c) => c.strCategory);
  const chosen = PREFERRED.filter((c) => available.includes(c)).slice(0, 8);
  if (chosen.length === 0) throw new Error('no categories');

  const perCat = await Promise.all(
    chosen.map(async (cat) => {
      const r = await fetch(`${MEALDB}/filter.php?c=${encodeURIComponent(cat)}`);
      const j = await r.json();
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

async function loadFromBackend() {
  const res = await fetch(`${API_BASE}/api/auth/foodData`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  const json = await res.json();
  return [json[0] || [], json[1] || []];
}

export async function loadMenu() {
  try {
    const real = await loadFromMealDb();
    if (real[0].length) return real;
  } catch (e) {
    console.warn('TheMealDB unavailable, falling back to backend menu:', e);
  }
  return loadFromBackend();
}

// Dynamic, live search across the ENTIRE TheMealDB database (not just loaded categories).
// Returns an array of foodItems in the UI shape. Empty array if nothing / on error.
export async function searchMenu(query) {
  const q = (query || '').trim();
  if (!q) return [];
  try {
    const r = await fetch(`${MEALDB}/search.php?s=${encodeURIComponent(q)}`);
    const j = await r.json();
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
  } catch (e) {
    console.warn('search failed:', e);
    return [];
  }
}
