import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatchCart } from './ContextReducer';
import { isVeg, minPrice } from '../foodUtils';

/*
  Smart Meal Builder — "Feed N people for ₹X".
  A real problem Swiggy/Zomato don't solve: you have a fixed budget and a group,
  and you want a balanced spread across categories, not manual trial-and-error.

  Greedy, diversity-first knapsack: round-robin the cheapest unused dish from each
  category while it fits the remaining budget, until the budget is spent or we've
  hit a sensible cap. Maximizes variety and category coverage under the budget.
*/
export default function MealBuilder({ items = [], onClose }) {
  const navigate = useNavigate();
  const dispatch = useDispatchCart();
  const [budget, setBudget] = useState(500);
  const [people, setPeople] = useState(2);
  const [vegOnly, setVegOnly] = useState(false);
  const [plan, setPlan] = useState(null);

  const pool = useMemo(() => {
    return items
      .map((it) => {
        const { size, price } = minPrice(it.options?.[0] || {});
        return { id: it._id, name: it.name, category: it.CategoryName, img: it.img, size, price, veg: it.veg !== undefined ? it.veg : isVeg(it.name) };
      })
      .filter((x) => x.price > 0 && (!vegOnly || x.veg));
  }, [items, vegOnly]);

  const build = () => {
    const byCat = {};
    pool.forEach((x) => { (byCat[x.category] = byCat[x.category] || []).push(x); });
    Object.values(byCat).forEach((arr) => arr.sort((a, b) => a.price - b.price));

    const cats = Object.keys(byCat);
    const cap = Math.max(people * 3, 6);
    const picked = [];
    let remaining = Number(budget) || 0;
    const idx = Object.fromEntries(cats.map((c) => [c, 0]));

    let progressed = true;
    while (picked.length < cap && progressed) {
      progressed = false;
      for (const c of cats) {
        const arr = byCat[c];
        while (idx[c] < arr.length && arr[idx[c]].price > remaining) idx[c]++;
        if (idx[c] < arr.length) {
          picked.push(arr[idx[c]]);
          remaining -= arr[idx[c]].price;
          idx[c]++;
          progressed = true;
          if (picked.length >= cap) break;
        }
      }
    }

    const total = picked.reduce((s, x) => s + x.price, 0);
    setPlan({ picked, total, leftover: (Number(budget) || 0) - total });
  };

  const addAll = async () => {
    if (!localStorage.getItem('token')) { navigate('/login'); return; }
    for (const x of plan.picked) {
      await dispatch({ type: 'ADD', id: x.id, name: x.name, price: x.price, qty: 1, size: x.size, img: x.img });
    }
    onClose();
  };

  return (
    <div className="fs-mb">
      <h2>🍽️ Smart Meal Builder</h2>
      <p className="fs-mb-sub">Tell us your budget and group size — we'll compose a balanced spread across the menu for you.</p>

      <div className="fs-mb-controls">
        <label>Budget (₹)
          <input type="number" min="50" step="50" value={budget} onChange={(e) => setBudget(e.target.value)} />
        </label>
        <label>People
          <input type="number" min="1" max="20" value={people} onChange={(e) => setPeople(e.target.value)} />
        </label>
        <label className="fs-mb-veg">
          <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} /> Veg only
        </label>
      </div>
      <button className="fs-btn-block" onClick={build}>Build my meal</button>

      {plan && (
        <div className="fs-mb-result">
          {plan.picked.length === 0 ? (
            <p className="fs-empty">Nothing fits that budget — try raising it a bit.</p>
          ) : (
            <>
              <div className="fs-mb-list">
                {plan.picked.map((x, i) => (
                  <div className="fs-mb-row" key={i}>
                    <span className={`vdot ${x.veg ? '' : 'nonveg'}`}></span>
                    <span className="nm">{x.name} <em>({x.size})</em></span>
                    <span className="pr">₹{x.price}</span>
                  </div>
                ))}
              </div>
              <div className="fs-mb-summary">
                <div><strong>{plan.picked.length}</strong> dishes · <strong>₹{plan.total}</strong> total
                  {plan.leftover >= 0 && <span className="left"> · ₹{plan.leftover} under budget</span>}
                </div>
                <div className="perhead">≈ ₹{Math.round(plan.total / Math.max(people, 1))} / person</div>
              </div>
              <button className="fs-btn-block" onClick={addAll}>Add all {plan.picked.length} to cart →</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
