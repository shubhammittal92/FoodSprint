import React from 'react'

export default function Footer() {
  return (
    <footer className="fs-footer">
      <div className="fs-footer-inner">
        <div>
          <h4><span style={{ color: '#fc8019' }}>🍴</span> FoodSprint</h4>
          <p>Fresh, fast and delicious. Browse the menu, build your cart and check out in seconds — food delivery made simple.</p>
        </div>
        <div>
          <h5>Company</h5>
          <ul>
            <li><a href="/">About us</a></li>
            <li><a href="/">Careers</a></li>
            <li><a href="/">Contact</a></li>
          </ul>
        </div>
        <div>
          <h5>Explore</h5>
          <ul>
            <li><a href="/">Starters</a></li>
            <li><a href="/">Pizza</a></li>
            <li><a href="/">Biryani / Rice</a></li>
          </ul>
        </div>
        <div>
          <h5>Follow</h5>
          <ul>
            <li><a href="https://github.com/shubhammittal92" target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li><a href="https://www.linkedin.com/in/shubham-mittal-ab165321b/" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
          </ul>
        </div>
      </div>
      <div className="fs-footer-bottom">
        <span>© {new Date().getFullYear()} FoodSprint</span>
        <span>Built with React · Node · MongoDB</span>
      </div>
    </footer>
  )
}
