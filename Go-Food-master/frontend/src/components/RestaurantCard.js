import React from 'react';

export default function RestaurantCard({ r, img, onOpen }) {
  return (
    <button className="fs-rcard" onClick={() => onOpen(r)}>
      <div className="fs-rcard-img">
        {img
          ? <img src={img} alt={r.name} loading="lazy"
              onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement.classList.add('noimg'); }} />
          : null}
        {r.rating ? <span className="fs-rrating">★ {r.rating}</span> : null}
        {r.openNow === false ? <span className="fs-rclosed">Closed</span> : null}
      </div>
      <div className="fs-rcard-body">
        <h3>{r.name}</h3>
        {r.cuisines.length ? <div className="fs-rcuisines">{r.cuisines.join(' · ')}</div> : null}
        <div className="fs-rmeta">
          <span>{r.locality}</span>
          {r.costForTwo ? <span>₹{r.costForTwo} for two</span> : null}
        </div>
        <span className="fs-rview">View menu →</span>
      </div>
    </button>
  );
}
