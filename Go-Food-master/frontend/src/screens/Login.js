import React, { useState } from 'react'
import Navbar from '../components/Navbar';
import { useNavigate, Link } from 'react-router-dom'
import { API_BASE } from '../api';

export default function Login() {
  const [credentials, setCredentials] = useState({ email: "", password: "" })
  let navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: credentials.email, password: credentials.password })
      });
      const json = await response.json()
      if (json.success) {
        localStorage.setItem('userEmail', credentials.email)
        localStorage.setItem('token', json.authToken)
        navigate("/");
      } else {
        alert(json.error || "Invalid email or password.")
      }
    } catch (err) {
      alert("Network error — the server may be waking up. Please try again in a few seconds.")
    }
  }

  const onChange = (e) => {
    setCredentials({ ...credentials, [e.target.name]: e.target.value })
  }

  return (
    <div>
      <Navbar />
      <div className="fs-auth">
        <form className="fs-auth-card" onSubmit={handleSubmit}>
          <h2>Welcome back 👋</h2>
          <p className="sub">Log in to order your favourites.</p>

          <div className="fs-field">
            <label htmlFor="email">Email address</label>
            <input type="email" id="email" name="email" value={credentials.email} onChange={onChange} required />
            <div className="hint">We'll never share your email.</div>
          </div>

          <div className="fs-field">
            <label htmlFor="password">Password</label>
            <input type="password" id="password" name="password" value={credentials.password} onChange={onChange} required />
          </div>

          <button type="submit" className="fs-btn-block">Log in</button>
          <p className="fs-auth-alt">New to FoodSprint? <Link to="/signup">Create an account</Link></p>
        </form>
      </div>
    </div>
  )
}
