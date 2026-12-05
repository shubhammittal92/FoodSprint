import React, { useEffect, useMemo, useState } from 'react';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import RestaurantCard from '../components/RestaurantCard';
import Modal from '../Modal';
import MealBuilder from '../components/MealBuilder';
import { isVeg } from '../foodUtils';
import { interpretCraving, restaurantMatches } from '../aiSearch';
import {
  CITIES, loadFoodMenus, buildPool, imagePicker,
  loadRestaurants, loadRestaurantMenu, FALLBACK_MENU,
} from '../menuSource';

export default function Home() {
  const [city, setCity] = useState('hyderabad');
  const [restaurants, setRestaurants] = useState([]);
  const [loadingR, setLoadingR] = useState(true);
  const [rErr, setRErr] = useState(false);

  const [pool, setPool] = useState({});
  const [selected, setSelected] = useState(null);
  const [menu, setMenu] = useState([[], []]);
  const [loadingMenu, setLoadingMenu] = useState(false);

  const [search, setSearch] = useState('');
  const [vegFilter, setVegFilter] = useState('all');
  const [activeCat, setActiveCat] = useState('All');
  const [showBuilder, setShowBuilder] = useState(false);

  const [craving, setCraving] = useState('');
  const [aiFilter, setAiFilter] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);

  const runCraving = async () => {
    const q = craving.trim();
    if (!q) return;
    setAiBusy(true);
    try {
      const f = await interpretCraving(q);
      setAiFilter(f);
    } finally {
      setAiBusy(false);
    }
  };
  const clearCraving = () => { setAiFilter(null); setCraving(''); };

  // photo pool (for restaurant banners + dish images)
  useEffect(() => {
    (async () => {
      try {
        const fm = await loadFoodMenus();
        setPool(buildPool(fm[0].length ? fm[0] : FALLBACK_MENU[0]));
      } catch {
        setPool(buildPool(FALLBACK_MENU[0]));
      }
    })();
  }, []);

  // restaurants for the chosen city
  useEffect(() => {
    let alive = true;
    setLoadingR(true); setRErr(false);
    (async () => {
      try {
        const list = await loadRestaurants(city);
        if (alive) setRestaurants(list);
      } catch (e) {
        if (alive) { setRestaurants([]); setRErr(true); }
      } finally {
        if (alive) setLoadingR(false);
      }
    })();
    return () => { alive = false; };
  }, [city]);

  // stable restaurant banner images
  const rImages = useMemo(() => {
    const pick = imagePicker(pool);
    const map = {};
    restaurants.forEach((r) => { map[r.id] = pick(`${r.cuisines.join(' ')} ${r.name}`); });
    return map;
  }, [restaurants, pool]);

  const openRestaurant = async (r) => {
    setSelected(r); setLoadingMenu(true); setMenu([[], []]);
    setSearch(''); setVegFilter('all'); setActiveCat('All');
    try {
      const m = await loadRestaurantMenu(r.id, pool);
      setMenu(m);
    } catch {
      setMenu([[], []]);
    } finally {
      setLoadingMenu(false);
    }
  };
  const backToList = () => { setSelected(null); setMenu([[], []]); setSearch(''); };

  const vegOf = (it) => (it.veg !== undefined ? it.veg : isVeg(it.name));
  const vegMatch = (it) => vegFilter === 'all' || (vegFilter === 'veg' ? vegOf(it) : !vegOf(it));

  const [items, cats] = menu;
  const isSearching = selected && search.trim().length > 0;
  const q = search.trim().toLowerCase();
  const searchResults = isSearching
    ? items.filter((it) => it.name.toLowerCase().includes(q) || (it.description || '').toLowerCase().includes(q))
    : [];
  const visibleCats = activeCat === 'All' ? cats : cats.filter((c) => c.CategoryName === activeCat);

  // restaurant list filtered by craving (AI) or the search box (name / cuisine)
  const rq = search.trim().toLowerCase();
  let shownRestaurants = restaurants;
  if (!selected && aiFilter) {
    const matched = restaurants.filter((r) => restaurantMatches(r, aiFilter));
    shownRestaurants = matched.length ? matched : restaurants;
  } else if (!selected && rq) {
    shownRestaurants = restaurants.filter((r) => r.name.toLowerCase().includes(rq) || r.cuisines.join(' ').includes(rq));
  }

  return (
    <div>
      <Navbar />

      {/* HERO */}
      <section className="fs-hero">
        <div className="fs-hero-emojis" aria-hidden="true"><span>🍕</span><span>🍔</span><span>🍜</span><span>🍗</span></div>
        {selected ? (
          <>
            <h1>{selected.name}</h1>
            <p>{selected.cuisines.join(' · ')}{selected.locality ? ` · ${selected.locality}` : ''}</p>
          </>
        ) : (
          <>
            <h1>Order from the best places in {CITIES.find((c) => c.slug === city)?.name}</h1>
            <p>Real restaurants, real menus. Pick a place and dig in.</p>
          </>
        )}
        <div className="fs-search">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder={selected ? 'Search this menu…' : 'Search restaurants or cuisines…'} />
        </div>
        {selected && items.length > 0 && (
          <button className="fs-hero-cta" onClick={() => setShowBuilder(true)}>🍽️ Build a meal for your budget</button>
        )}
      </section>

      <div className="fs-wrap">
        {/* ---------- RESTAURANT LIST VIEW ---------- */}
        {!selected && (
          <>
            <div className="fs-cats">
              {CITIES.map((c) => (
                <button key={c.slug} className={`fs-chip ${city === c.slug ? 'active' : ''}`} onClick={() => setCity(c.slug)}>{c.name}</button>
              ))}
            </div>

            <div className="fs-ai">
              <div className="fs-ai-bar">
                <span className="fs-ai-ic">✨</span>
                <input
                  type="text"
                  value={craving}
                  onChange={(e) => setCraving(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') runCraving(); }}
                  placeholder="Craving something? e.g. “spicy north indian”, “something sweet”, “veg chinese”"
                />
                <button className="fs-ai-go" onClick={runCraving} disabled={aiBusy}>{aiBusy ? 'Thinking…' : 'Find'}</button>
              </div>
              {aiFilter && (
                <div className="fs-ai-banner">
                  <span>{aiFilter.ai ? '✨ AI' : '✨'} picked for “{aiFilter.query}”:</span>
                  {aiFilter.cuisines.slice(0, 4).map((c) => <em key={c}>{c}</em>)}
                  {aiFilter.spicy ? <em>🌶 spicy</em> : null}
                  {aiFilter.veg === true ? <em>🟢 veg</em> : aiFilter.veg === false ? <em>🔴 non-veg</em> : null}
                  <button className="fs-ai-clear" onClick={clearCraving}>clear ✕</button>
                </div>
              )}
            </div>

            {loadingR ? (
              <>
                <div className="fs-loading-note"><span className="fs-spinner" /> Finding great restaurants near you…</div>
                <div className="fs-grid">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="fs-skel-card"><div className="img" /><div className="lines"><div /><div /><div /></div></div>
                  ))}
                </div>
              </>
            ) : rErr || restaurants.length === 0 ? (
              <div className="fs-empty">Couldn’t load restaurants for {CITIES.find((c) => c.slug === city)?.name} right now. Try another city.</div>
            ) : (
              <section className="fs-section">
                <div className="fs-section-head"><h2>Restaurants in {CITIES.find((c) => c.slug === city)?.name}</h2><span className="count">{shownRestaurants.length} places</span></div>
                <hr className="fs-divider" />
                <div className="fs-grid">
                  {shownRestaurants.map((r) => (
                    <RestaurantCard key={r.id} r={r} img={rImages[r.id]} onOpen={openRestaurant} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* ---------- MENU VIEW ---------- */}
        {selected && (
          <>
            <div className="fs-menubar">
              <button className="fs-back" onClick={backToList}>← All restaurants</button>
              {selected.rating ? <span className="fs-mrating">★ {selected.rating}{selected.ratingCount ? ` (${selected.ratingCount.toLocaleString()})` : ''}</span> : null}
              {selected.costForTwo ? <span className="fs-mcost">₹{selected.costForTwo} for two</span> : null}
            </div>

            {loadingMenu ? (
              <div className="fs-grid">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="fs-skel-card"><div className="img" /><div className="lines"><div /><div /><div /></div></div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="fs-empty">This restaurant’s menu isn’t available yet. Pick another from the list.</div>
            ) : (
              <>
                <div className="fs-filterbar">
                  <div className="fs-cats">
                    <button className={`fs-chip ${activeCat === 'All' ? 'active' : ''}`} onClick={() => setActiveCat('All')}>All</button>
                    {cats.map((c) => (
                      <button key={c._id || c.CategoryName} className={`fs-chip ${activeCat === c.CategoryName ? 'active' : ''}`} onClick={() => setActiveCat(c.CategoryName)}>{c.CategoryName}</button>
                    ))}
                  </div>
                  <div className="fs-vegtoggle">
                    <button className={`fs-veg-btn ${vegFilter === 'all' ? 'active' : ''}`} onClick={() => setVegFilter('all')}>All</button>
                    <button className={`fs-veg-btn veg ${vegFilter === 'veg' ? 'active' : ''}`} onClick={() => setVegFilter('veg')}><span className="d"></span>Veg</button>
                    <button className={`fs-veg-btn nonveg ${vegFilter === 'nonveg' ? 'active' : ''}`} onClick={() => setVegFilter('nonveg')}><span className="d"></span>Non-veg</button>
                  </div>
                </div>

                {isSearching ? (
                  <section className="fs-section">
                    <div className="fs-section-head"><h2>Results for “{search.trim()}”</h2><span className="count">{searchResults.filter(vegMatch).length} found</span></div>
                    <hr className="fs-divider" />
                    {searchResults.filter(vegMatch).length === 0 ? (
                      <div className="fs-empty">No dishes match “{search.trim()}” in this menu.</div>
                    ) : (
                      <div className="fs-grid">
                        {searchResults.filter(vegMatch).map((it) => <Card key={it._id} foodItem={it} options={it.options[0]} />)}
                      </div>
                    )}
                  </section>
                ) : (
                  visibleCats.map((data) => {
                    const secItems = items.filter((it) => it.CategoryName === data.CategoryName && vegMatch(it));
                    if (secItems.length === 0) return null;
                    return (
                      <section className="fs-section" key={data._id || data.CategoryName}>
                        <div className="fs-section-head"><h2>{data.CategoryName}</h2><span className="count">{secItems.length} item{secItems.length > 1 ? 's' : ''}</span></div>
                        <hr className="fs-divider" />
                        <div className="fs-grid">
                          {secItems.map((it) => <Card key={it._id} foodItem={it} options={it.options[0]} />)}
                        </div>
                      </section>
                    );
                  })
                )}
              </>
            )}
          </>
        )}
      </div>

      <Footer />

      {showBuilder && (
        <Modal onClose={() => setShowBuilder(false)}>
          <MealBuilder items={items} onClose={() => setShowBuilder(false)} />
        </Modal>
      )}
    </div>
  );
}
