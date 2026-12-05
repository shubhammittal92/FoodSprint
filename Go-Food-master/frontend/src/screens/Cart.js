import React, { useState } from 'react'
import { useCart, useDispatchCart } from '../components/ContextReducer';
import { API_BASE } from '../api';

const FREE_DELIVERY_AT = 499;

export default function Cart() {
  const data = useCart();
  const dispatch = useDispatchCart();
  const [split, setSplit] = useState(1);
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(false);

  if (data.length === 0) {
    return (
      <div className="fs-cart">
        <div className="fs-cart-empty">🛒 Your cart is empty.<br />Add something tasty from the menu!</div>
      </div>
    )
  }

  const handleCheckOut = async () => {
    setPlacing(true);
    try {
      const userEmail = localStorage.getItem("userEmail");
      const response = await fetch(`${API_BASE}/api/auth/orderData`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_data: data, email: userEmail, order_date: new Date().toDateString() })
      });
      if (response.status === 200) {
        setPlaced(true);
        setTimeout(() => dispatch({ type: "DROP" }), 1400);
      } else {
        alert("Could not place order. Please make sure you're logged in.");
      }
    } catch (err) {
      alert("Network error — the server may be waking up. Please try again.");
    } finally {
      setPlacing(false);
    }
  }

  const totalPrice = data.reduce((total, food) => total + food.price, 0)
  const freeNow = totalPrice >= FREE_DELIVERY_AT;
  const pct = Math.min(100, Math.round((totalPrice / FREE_DELIVERY_AT) * 100));
  const away = FREE_DELIVERY_AT - totalPrice;

  if (placed) {
    return (
      <div className="fs-cart">
        <div className="fs-order-done">
          <div className="tick">✓</div>
          <h2>Order placed!</h2>
          <p>Your food is on its way. 🛵</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fs-cart">
      <h2>Your cart</h2>

      {/* free-delivery progress */}
      <div className={`fs-freebar ${freeNow ? 'done' : ''}`}>
        <div className="msg">
          {freeNow ? '🎉 You’ve unlocked FREE delivery!' : `Add ₹${away} more to get FREE delivery 🛵`}
        </div>
        <div className="track"><div className="fill" style={{ width: pct + '%' }} /></div>
      </div>

      <table className="fs-cart-table">
        <thead>
          <tr><th>#</th><th>Item</th><th>Qty</th><th>Size</th><th>Amount</th><th></th></tr>
        </thead>
        <tbody>
          {data.map((food, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td className="name">{food.name}</td>
              <td>{food.qty}</td>
              <td>{food.size}</td>
              <td>₹{food.price}</td>
              <td>
                <button className="fs-trash" aria-label="Remove" onClick={() => dispatch({ type: "REMOVE", index })}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M10 11v6M14 11v6" />
                  </svg>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* bill split */}
      <div className="fs-split">
        <span>Split the bill between</span>
        <div className="stepper">
          <button onClick={() => setSplit((s) => Math.max(1, s - 1))}>−</button>
          <span>{split}</span>
          <button onClick={() => setSplit((s) => s + 1)}>+</button>
        </div>
        <span>{split > 1 ? `= ₹${Math.ceil(totalPrice / split)} each` : 'person'}</span>
      </div>

      <div className="fs-cart-total">
        <span className="t">Total: ₹{totalPrice}</span>
        <button className="fs-checkout" onClick={handleCheckOut} disabled={placing}>
          {placing ? 'Placing…' : 'Check out'}
        </button>
      </div>
    </div>
  )
}
