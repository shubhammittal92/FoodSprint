import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatchCart, useCart } from './ContextReducer'
import { isVeg } from '../foodUtils'

export default function Card(props) {
  let data = useCart();
  let navigate = useNavigate()
  const [qty, setQty] = useState(1)
  const [size, setSize] = useState("")
  const priceRef = useRef();
  let options = props.options;
  let priceOptions = Object.keys(options);
  const dispatch = useDispatchCart();

  const handleClick = () => {
    if (!localStorage.getItem("token")) {
      navigate("/login")
    }
  }

  const handleQty = (e) => setQty(e.target.value);
  const handleOptions = (e) => setSize(e.target.value);

  const handleAddToCart = async () => {
    if (!props.foodItem) {
      console.error("foodItem is undefined");
      return;
    }
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    let food = []
    for (const item of data) {
      if (item.id === props.foodItem._id) { food = item; break; }
    }

    if (food.length !== 0) {
      if (food.size === size) {
        await dispatch({ type: "UPDATE", id: props.foodItem._id, price: finalPrice, qty: qty })
      } else {
        await dispatch({ type: "ADD", id: props.foodItem._id, name: props.foodItem.name, price: finalPrice, qty: qty, size: size, img: props.foodItem?.img })
      }
    } else {
      await dispatch({ type: "ADD", id: props.foodItem._id, name: props.foodItem.name, price: finalPrice, qty: qty, size: size, img: props.foodItem?.img })
    }
  }

  useEffect(() => {
    setSize(priceRef.current.value)
  }, [])

  let finalPrice = qty * parseInt(options[size] || 0);

  return (
    <div className="fs-card">
      <div className="fs-card-img">
        <img src={props.foodItem?.img} alt={props.foodItem?.name} loading="lazy"
          onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement.classList.add('noimg'); }} />
        {(props.foodItem?.veg !== undefined ? props.foodItem.veg : isVeg(props.foodItem?.name))
          ? <span className="veg" title="Veg"></span>
          : <span className="veg nonveg" title="Non-veg"></span>}
      </div>
      <div className="fs-card-body">
        <h3>{props.foodItem?.name}</h3>
        {props.foodItem?.restaurant
          ? <div className="fs-rest">🏪 {props.foodItem.restaurant}{props.foodItem?.locality ? ` · ${props.foodItem.locality}` : ''}</div>
          : null}
        <p className="fs-card-desc">{props.foodItem?.description}</p>

        <div className="fs-card-controls">
          <select className="fs-select" onClick={handleClick} onChange={handleQty} aria-label="Quantity">
            {Array.from(Array(6), (e, i) => (
              <option key={i + 1} value={i + 1}>{i + 1} pc</option>
            ))}
          </select>
          <select className="fs-select" ref={priceRef} onClick={handleClick} onChange={handleOptions} aria-label="Size">
            {priceOptions.map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>

        <div className="fs-card-foot">
          <span className="fs-price">₹{finalPrice}</span>
          <button className="fs-add" onClick={handleAddToCart}>ADD</button>
        </div>
      </div>
    </div>
  )
}
