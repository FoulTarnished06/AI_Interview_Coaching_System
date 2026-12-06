import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import { useScrollChrome } from './useScrollChrome'

const LINKS = [
  { to: '/app', label: 'Home', match: (p: string, mock: boolean) => p === '/app' && !mock },
  { to: '/app/new', label: 'Practice', match: (p: string, mock: boolean) => (p === '/app/new' && !mock) || /^\/app\/session\/[^/]+$/.test(p) },
  { to: '/app/new?mode=mock', label: 'Mock interview', match: (p: string, mock: boolean) => p === '/app/new' && mock },
  { to: '/app/progress', label: 'Progress', match: (p: string) => p === '/app/progress' || p.endsWith('/report') },
]

export default function AppShell() {
  const { bar, header } = useScrollChrome()
  const { pathname, search } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const mock = new URLSearchParams(search).get('mode') === 'mock'
  const initials = (user?.name ?? '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  useEffect(() => {
    window.scrollTo(0, 0)
    setMenuOpen(false)
    setUserOpen(false)
  }, [pathname, search])

  return (
    <>
      <div className="progress" ref={bar} aria-hidden="true" />
      <header className="site-header" ref={header}>
        <div className="wrap bar">
          <Logo to="/app" />
          <nav className={`app-nav${menuOpen ? ' open' : ''}`} aria-label="Main" id="app-nav">
            {LINKS.map((l) => (
              <Link key={l.label} to={l.to} className={l.match(pathname, mock) ? 'active' : ''}
                aria-current={l.match(pathname, mock) ? 'page' : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="bar-end">
            <ThemeToggle />
            <div className="user-menu" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setUserOpen(false) }}>
              <button className="user-btn" type="button" aria-expanded={userOpen} aria-haspopup="menu" onClick={() => setUserOpen((o) => !o)}
                aria-label={`Account menu for ${user?.name ?? 'you'}`}>
                <span className="initials" aria-hidden="true">{initials}</span>
              </button>
              {userOpen && (
                <div className="user-pop" role="menu">
                  <p className="user-id"><strong>{user?.name}</strong><span>{user?.email}</span></p>
                  <Link role="menuitem" to="/app/settings">Settings and interviewer</Link>
                  <Link role="menuitem" to="/app/progress">Your progress</Link>
                  <button role="menuitem" type="button" onClick={async () => { await logout(); navigate('/') }}>Log out</button>
                </div>
              )}
            </div>
            <button className="menu-btn" type="button" aria-expanded={menuOpen} aria-controls="app-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen((o) => !o)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="wrap footer-row">
          <span>Interview Coach</span>
          <Link to="/">About this project</Link>
        </div>
      </footer>
    </>
  )
}
