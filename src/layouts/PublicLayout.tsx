import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Cpu, Menu, X } from 'lucide-react'
import { LabLanguageProvider } from '../features/virtual-lab/components/language'

const links = [
  ['/', 'Home'],
  ['/about', 'About'],
  ['/program', 'Program'],
  ['/schools', 'Schools'],
  ['/schedule', 'Schedule'],
  ['/projects', 'Projects'],
  ['/team', 'Team'],
  ['/gallery', 'Gallery'],
  ['/resources', 'Resources'],
  ['/impact', 'Impact'],
  ['/virtual-lab', 'Virtual Lab'],
  ['/login', 'Sign in'],
]

export default function PublicLayout() {
  const [open, setOpen] = useState(false)
  return (
    <div className="site-shell">
      <header className="header">
        <div className="container nav-wrap">
          <Link className="brand" to="/" aria-label="TechRoots home">
            <span className="brand-mark"><Cpu size={22} /></span>
            <span><strong>TechRoots</strong><small>Free STEM Outreach</small></span>
          </Link>
          <button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle navigation">
            {open ? <X /> : <Menu />}
          </button>
          <nav className={open ? 'nav open' : 'nav'} aria-label="Main navigation">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>{label}</NavLink>
            ))}
          </nav>
          <Link className="button button-small nav-cta" to="/volunteer" onClick={() => setOpen(false)}>Volunteer</Link>
        </div>
      </header>
      <main><LabLanguageProvider><Outlet /></LabLanguageProvider></main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <div className="brand footer-brand"><span className="brand-mark"><Cpu size={22} /></span><span><strong>TechRoots</strong><small>Free STEM Outreach</small></span></div>
            <p>Practical technology education for government school students across Andhra Pradesh.</p>
          </div>
          <div><h3>Explore</h3><Link to="/program">Our Program</Link><Link to="/schools">Our Schools</Link><Link to="/resources">Learning Resources</Link></div>
          <div><h3>Participate</h3><Link to="/volunteer">Volunteer</Link><Link to="/contact">Request a Workshop</Link><Link to="/login">User login</Link><Link to="/signup">Create account</Link><Link to="/privacy">Privacy Policy</Link></div>
        </div>
        <div className="container footer-bottom"><span>© {new Date().getFullYear()} TechRoots</span><Link to="/login">Login</Link></div>
      </footer>
    </div>
  )
}
