import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import Navbar from '../components/Navbar';
import { API_BASE } from '../api';

export default function Signup() {
  const [credentials, setCredentials] = useState({ name: "", email: "", password: "" })
  const [address, setAddress] = useState("");
  const [detecting, setDetecting] = useState(false);
  const navigate = useNavigate()

  // Optional convenience: auto-fill the address field from the browser location.
  // Never blocks signup — any failure just leaves the field for manual entry.
  const handleDetect = async () => {
    setDetecting(true);
    try {
      const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej));
      const lat = pos.coords.latitude, long = pos.coords.longitude;
      const response = await fetch(`${API_BASE}/api/auth/getlocation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latlong: { lat, long } })
      });
      const { location } = await response.json();
      if (location) setAddress(location);
    } catch (err) {
      alert("Couldn't detect your location — please type your address instead.");
    } finally {
      setDetecting(false);
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const location = address.trim();
    if (!location) { alert("Please enter your address."); return; }

    try {
      const response = await fetch(`${API_BASE}/api/auth/createuser`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: credentials.name,
          email: credentials.email,
          password: credentials.password,
          location
        })
      });
      const json = await response.json();
      if (json.success) {
        // auto-login: store the returned token + email and go straight to the menu
        localStorage.setItem('token', json.authToken);
        localStorage.setItem('userEmail', credentials.email);
        navigate("/");
      } else if (json.error && json.error.toLowerCase().includes("unique")) {
        alert("This email is already registered. Please log in instead.");
        navigate("/login");
      } else if (json.error) {
        alert(json.error);
      } else if (json.errors) {
        alert(json.errors.map((x) => x.msg).join("\n"));
      } else {
        alert("Could not create account. Please check your details.");
      }
    } catch (err) {
      alert("Network error — the server may be waking up. Please try again in a few seconds.");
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
            <input type="text" id="name" name="name" value={credentials.name} onChange={onChange} minLength={3} required />
          </div>

          <div className="fs-field">
            <label htmlFor="email">Email address</label>
            <input type="email" id="email" name="email" value={credentials.email} onChange={onChange} required />
          </div>

          <div className="fs-field">
            <label htmlFor="address">Address</label>
            <input type="text" id="address" name="address" placeholder="Type your address (or auto-detect below)" value={address} onChange={(e) => setAddress(e.target.value)} required />
            <button type="button" onClick={handleDetect} className="fs-btn-ghost" disabled={detecting}>
              {detecting ? "Detecting…" : "📍 Use my current location"}
            </button>
          </div>

          <div className="fs-field">
            <label htmlFor="password">Password</label>
            <input type="password" id="password" name="password" value={credentials.password} onChange={onChange} minLength={5} required />
            <div className="hint">At least 5 characters.</div>
          </div>

          <button type="submit" className="fs-btn-block">Sign up</button>
          <p className="fs-auth-alt">Already have an account? <Link to="/login">Log in</Link></p>
        </form>
      </div>
    </div>
  )
}
