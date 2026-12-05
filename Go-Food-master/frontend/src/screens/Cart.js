import React from 'react'
import { useCart, useDispatchCart } from '../components/ContextReducer';
import { API_BASE } from '../api';

export default function Cart() {
  let data = useCart();
  let dispatch = useDispatchCart();

  if (data.length === 0) {
    return (
      <div className="fs-cart">
        <div className="fs-cart-empty">🛒 Your cart is empty.<br />Add something tasty from the menu!</div>
      </div>
    )
  }

  const handleCheckOut = async () => {
    let userEmail = localStorage.getItem("userEmail");
    let response = await fetch(`${API_BASE}/api/auth/orderData`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_data: data,
        email: userEmail,
        order_date: new Date().toDateString()
      })
    });
    if (response.status === 200) {
      dispatch({ type: "DROP" })
    }
  }

  let totalPrice = data.reduce((total, food) => total + food.price, 0)

  return (
    <div className="fs-cart">
      <h2>Your cart</h2>
      <table className="fs-cart-table">
        <thead>
          <tr>
            <th>#</th><th>Item</th><th>Qty</th><th>Size</th><th>Amount</th><th></th>
          </tr>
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

      <div className="fs-cart-total">
        <span className="t">Total: ₹{totalPrice}</span>
        <button className="fs-checkout" onClick={handleCheckOut}>Check out</button>
      </div>
    </div>
  )
}
