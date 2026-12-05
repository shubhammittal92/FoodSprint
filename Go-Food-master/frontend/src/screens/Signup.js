import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import Navbar from '../components/Navbar';
import { API_BASE } from '../api';

export default function Signup() {
  const [credentials, setCredentials] = useState({ name: "", email: "", password: "", geolocation: "" })
  let [address, setAddress] = useState("");
  let navigate = useNavigate()

  const handleClick = async (e) => {
    e.preventDefault();
    let navLocation = () => new Promise((res, rej) => {
      navigator.geolocation.getCurrentPosition(res, rej);
    });
    let latlong = await navLocation().then(res => [res.coords.latitude, res.coords.longitude])
    let [lat, long] = latlong
    const response = await fetch(`${API_BASE}/api/auth/getlocation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latlong: { lat, long } })
    });
    const { location } = await response.json()
    setAddress(location);
    setCredentials({ ...credentials, geolocation: location })
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const response = await fetch(`${API_BASE}/api/auth/createuser`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: credentials.name, email: credentials.email, password: credentials.password, location: credentials.geolocation })
    });
    const json = await response.json()
    if (json.success) {
      localStorage.setItem('token', json.authToken)
      navigate("/login")
    } else {
      alert("Enter valid credentials")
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
          <h2>Create your account</h2>
          <p className="sub">Sign up and start ordering in minutes.</p>

          <div className="fs-field">
            <label htmlFor="name">Name</label>
            <input type="text" id="name" name="name" value={credentials.name} onChange={onChange} required />
          </div>

          <div className="fs-field">
            <label htmlFor="email">Email address</label>
            <input type="email" id="email" name="email" value={credentials.email} onChange={onChange} required />
          </div>

          <div className="fs-field">
            <label htmlFor="address">Address</label>
            <input type="text" id="address" name="address" placeholder="Click below to auto-detect" value={address} onChange={(e) => setAddress(e.target.value)} />
            <button type="button" onClick={handleClick} className="fs-btn-ghost">📍 Use my current location</button>
          </div>

          <div className="fs-field">
            <label htmlFor="password">Password</label>
            <input type="password" id="password" name="password" value={credentials.password} onChange={onChange} required />
          </div>

          <button type="submit" className="fs-btn-block">Sign up</button>
          <p className="fs-auth-alt">Already have an account? <Link to="/login">Log in</Link></p>
        </form>
      </div>
    </div>
  )
}
