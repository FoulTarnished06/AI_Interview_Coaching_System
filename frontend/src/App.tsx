import { useEffect, useRef } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useTheme } from './hooks'
import HistoryPage from './pages/HistoryPage'
import HomePage from './pages/HomePage'
import MockPage from './pages/MockPage'
import PracticePage from './pages/PracticePage'
import ReportPage from './pages/ReportPage'
import SetupPage from './pages/SetupPage'

function useScrollChrome() {
  const bar = useRef<HTMLDivElement>(null)
  const header = useRef<HTMLElement>(null)
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`
      header.current?.classList.toggle('scrolled', scrollY > 8)
    }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    onScroll()
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll) }
  }, [])
  return { bar, header }
}

export default function App() {
  const [theme, setTheme] = useTheme()
  const { bar, header } = useScrollChrome()
  const { pathname, search } = useLocation()
  const mockSetup = new URLSearchParams(search).get('mode') === 'mock'
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const isMock = pathname.startsWith('/mock/')

  return (
    <>
      <div className="progress" ref={bar} aria-hidden="true" />
      <header className="site-header" ref={header}>
        <div className="wrap">
          <Link className="logo" to="/">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path d="M5 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 5v-5H8a3 3 0 0 1-3-3V7z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
              <path d="M10 11.5l2.5 2.5L18 9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Interview Coach
          </Link>
          <nav className="main-nav" aria-label="Main">
            <Link className={`nav-link${pathname === '/new' && !mockSetup ? ' active' : ''}`} to="/new">Practice</Link>
            <Link className={`nav-link${(pathname === '/new' && mockSetup) || isMock ? ' active' : ''}`} to="/new?mode=mock">Mock interview</Link>
            <NavLink className="nav-link" to="/history">Progress</NavLink>
            <div className="theme-toggle" role="group" aria-label="Colour theme">
              <button type="button" aria-label="Linen, light theme" aria-pressed={theme === 'linen'} onClick={() => setTheme('linen')}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
                <span>Linen</span>
              </button>
              <button type="button" aria-label="Evening, dark theme" aria-pressed={theme === 'evening'} onClick={() => setTheme('evening')}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>
                <span>Evening</span>
              </button>
            </div>
          </nav>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/new" element={<SetupPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/session/:id" element={<PracticePage />} />
          <Route path="/session/:id/report" element={<ReportPage />} />
          <Route path="/mock/:id" element={<MockPage />} />
          <Route path="*" element={<div className="wrap page-body empty"><h2>Page not found</h2><p>That link doesn't lead anywhere.</p><Link className="btn primary" to="/">Go home</Link></div>} />
        </Routes>
      </main>
      {!isMock && <footer className="site-footer"><div className="wrap">Interview Coach, Project Exhibition 2</div></footer>}
    </>
  )
}
