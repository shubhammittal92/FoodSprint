import React, { useEffect, useState } from 'react';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Modal from '../Modal';
import MealBuilder from '../components/MealBuilder';
import { isVeg } from '../foodUtils';
import { loadMenu, searchMenu } from '../menuSource';

export default function Home() {
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('All');
  const [vegFilter, setVegFilter] = useState('all'); // all | veg | nonveg
  const [showBuilder, setShowBuilder] = useState(false);
  const [foodCat, setFoodCat] = useState([]);
  const [foodItem, setFoodItem] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const loadData = async () => {
    try {
      const [items, cats] = await loadMenu();
      setFoodItem(items);
      setFoodCat(cats);
    } catch (error) {
      console.error('Error loading menu:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  // Dynamic live search: query the whole database as the user types (debounced).
  useEffect(() => {
    const q = search.trim();
    if (!q) { setSearchResults([]); setSearching(false); return; }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const results = await searchMenu(q);
        setSearchResults(results);
      } catch (e) {
        const ql = q.toLowerCase();
        setSearchResults(foodItem.filter((it) => it.name.toLowerCase().includes(ql)));
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [search, foodItem]);

  const vegOf = (item) => (item.veg !== undefined ? item.veg : isVeg(item.name));
  const vegMatch = (item) =>
    vegFilter === 'all' || (vegFilter === 'veg' ? vegOf(item) : !vegOf(item));

  const isSearching = search.trim().length > 0;

  const visibleCats = activeCat === 'All'
    ? foodCat
    : foodCat.filter((c) => c.CategoryName === activeCat);

  return (
    <div>
      <Navbar />

      {/* HERO */}
      <section className="fs-hero">
        <div className="fs-hero-emojis" aria-hidden="true">
          <span>🍕</span><span>🍔</span><span>🍜</span><span>🍗</span>
        </div>
        <h1>Hungry? You're in the right place.</h1>
        <p>Order from our kitchen — fresh starters, wood-fired pizzas and dum biryanis, delivered fast.</p>
        <div className="fs-search">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            placeholder="Search for dishes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="fs-hero-cta" onClick={() => setShowBuilder(true)}>
          🍽️ Build a meal for your budget
        </button>
      </section>

      <div className="fs-wrap">
        {/* CATEGORY CHIPS */}
        {foodCat.length > 0 && (
          <div className="fs-filterbar">
            <div className="fs-cats">
              <button className={`fs-chip ${activeCat === 'All' ? 'active' : ''}`} onClick={() => setActiveCat('All')}>All</button>
              {foodCat.map((c) => (
                <button
                  key={c._id || c.CategoryName}
                  className={`fs-chip ${activeCat === c.CategoryName ? 'active' : ''}`}
                  onClick={() => setActiveCat(c.CategoryName)}
                >
                  {c.CategoryName}
                </button>
              ))}
            </div>
            <div className="fs-vegtoggle">
              <button className={`fs-veg-btn ${vegFilter === 'all' ? 'active' : ''}`} onClick={() => setVegFilter('all')}>All</button>
              <button className={`fs-veg-btn veg ${vegFilter === 'veg' ? 'active' : ''}`} onClick={() => setVegFilter('veg')}><span className="d"></span>Veg</button>
              <button className={`fs-veg-btn nonveg ${vegFilter === 'nonveg' ? 'active' : ''}`} onClick={() => setVegFilter('nonveg')}><span className="d"></span>Non-veg</button>
            </div>
          </div>
        )}

        {/* MENU */}
        {loading ? (
          <>
            <div className="fs-skel-cat">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="fs-skel-chip" />)}
            </div>
            <div className="fs-loading-note"><span className="fs-spinner" /> Warming up the kitchen… first load can take a few seconds.</div>
            <div className="fs-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="fs-skel-card">
                  <div className="img" />
                  <div className="lines"><div /><div /><div /></div>
                </div>
              ))}
            </div>
          </>
        ) : isSearching ? (
          <section className="fs-section">
            <div className="fs-section-head">
              <h2>Results for “{search.trim()}”</h2>
              {!searching && <span className="count">{searchResults.filter(vegMatch).length} found</span>}
            </div>
            <hr className="fs-divider" />
            {searching ? (
              <div className="fs-grid">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="fs-skel-card"><div className="img" /><div className="lines"><div /><div /><div /></div></div>
                ))}
              </div>
            ) : searchResults.filter(vegMatch).length === 0 ? (
              <div className="fs-empty">No dishes found for “{search.trim()}”. Try a dish or cuisine — e.g. “chicken”, “pasta”, “indian”, “dessert”.</div>
            ) : (
              <div className="fs-grid">
                {searchResults.filter(vegMatch).map((item) => (
                  <Card key={item._id} foodItem={item} options={item.options[0]} />
                ))}
              </div>
            )}
          </section>
        ) : visibleCats.length === 0 ? (
          <div className="fs-empty">No items available right now.</div>
        ) : (
          visibleCats.map((data) => {
            const items = foodItem.filter(
              (item) => item.CategoryName === data.CategoryName && vegMatch(item)
            );
            if (items.length === 0) return null;
            return (
              <section className="fs-section" key={data._id || data.CategoryName}>
                <div className="fs-section-head">
                  <h2>{data.CategoryName}</h2>
                  <span className="count">{items.length} item{items.length > 1 ? 's' : ''}</span>
                </div>
                <hr className="fs-divider" />
                <div className="fs-grid">
                  {items.map((filterItem) => (
                    <Card key={filterItem._id} foodItem={filterItem} options={filterItem.options[0]} />
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>

      <Footer />

      {showBuilder && (
        <Modal onClose={() => setShowBuilder(false)}>
          <MealBuilder items={foodItem} onClose={() => setShowBuilder(false)} />
        </Modal>
      )}
    </div>
  );
}
