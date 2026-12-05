import { NavLink, Route, Routes } from 'react-router-dom'
import HistoryPage from './pages/HistoryPage'
import PracticePage from './pages/PracticePage'
import ReportPage from './pages/ReportPage'
import SetupPage from './pages/SetupPage'

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">IC</span> Interview Coach
        </NavLink>
        <nav>
          <NavLink to="/" end>New interview</NavLink>
          <NavLink to="/history">History</NavLink>
        </nav>
      </header>
      <main className="content">
        <Routes>
          <Route path="/" element={<SetupPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/session/:id" element={<PracticePage />} />
          <Route path="/session/:id/report" element={<ReportPage />} />
          <Route path="*" element={<p className="muted">Page not found.</p>} />
        </Routes>
      </main>
    </div>
  )
}
