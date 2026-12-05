import React, { useState } from 'react'
import { Link, useNavigate } from "react-router-dom";
import { useCart } from './ContextReducer';
import Modal from '../Modal';
import Cart from '../screens/Cart';

export default function Navbar() {
    const [cartView, setCartView] = useState(false)
    const [menuOpen, setMenuOpen] = useState(false)
    const navigate = useNavigate();
    const items = useCart();
    const loggedIn = !!localStorage.getItem("token");

    const handleLogout = () => {
        localStorage.removeItem('token')
        navigate("/login")
    }

    return (
        <nav className="fs-nav">
            <div className="fs-nav-inner">
                <Link className="fs-brand" to="/">
                    <span className="spark">🍴</span> Food<span className="spark">Sprint</span>
                </Link>

                <button className="fs-burger" aria-label="menu" onClick={() => setMenuOpen(o => !o)}>☰</button>

                <div className={`fs-nav-links ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)}>
                    <Link to="/">Home</Link>
                    {loggedIn && <Link to="/myorder">My Orders</Link>}

                    {!loggedIn ? (
                        <>
                            <Link className="fs-navbtn fs-btn-outline" to="/login">Log in</Link>
                            <Link className="fs-navbtn fs-btn-primary" to="/signup">Sign up</Link>
                        </>
                    ) : (
                        <>
                            <button className="fs-navbtn fs-btn-outline" onClick={(e) => { e.stopPropagation(); setCartView(true); }}>
                                🛒 Cart
                                <span className="fs-cart-badge">{items.length}</span>
                            </button>
                            <button className="fs-navbtn fs-btn-primary" onClick={handleLogout}>Log out</button>
                        </>
                    )}
                </div>
            </div>

            {cartView && <Modal onClose={() => setCartView(false)}><Cart /></Modal>}
        </nav>
    )
}
