import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { AuthProvider, RequireAuth } from './auth'
import QuoteBackdrop from './components/QuoteBackdrop'
import AppShell from './layout/AppShell'
import Dashboard from './pages/Dashboard'
import HistoryPage from './pages/HistoryPage'
import Landing from './pages/Landing'
import MockPage from './pages/MockPage'
import PracticePage from './pages/PracticePage'
import ReportPage from './pages/ReportPage'
import SetupPage from './pages/SetupPage'
import AuthPage from './pages/AuthPage'
import SettingsPage from './pages/SettingsPage'
import { Link } from 'react-router-dom'

function Redirect({ to }: { to: (p: Record<string, string | undefined>) => string }) {
  const params = useParams()
  return <Navigate replace to={to(params)} />
}

function NotFound() {
  return (
    <div className="wrap page-body empty">
      <h2>Page not found</h2>
      <p>That link doesn't lead anywhere.</p>
      <Link className="btn primary" to="/app">Go to the app</Link>
    </div>
  )
}

export default function App() {
  const { pathname } = useLocation()
  // Not during the video call, where it would distract.
  const quotes = !pathname.startsWith('/app/mock/')
  return (
    <AuthProvider>
    <a className="skip-link" href="#main">Skip to content</a>
    {quotes && <QuoteBackdrop />}
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route path="/app/mock/:id" element={<RequireAuth><MockPage /></RequireAuth>} />
      <Route path="/app" element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route index element={<Dashboard />} />
        <Route path="new" element={<SetupPage />} />
        <Route path="progress" element={<HistoryPage />} />
        <Route path="session/:id" element={<PracticePage />} />
        <Route path="session/:id/report" element={<ReportPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      {/* Old addresses from the first version */}
      <Route path="/new" element={<Navigate replace to="/app/new" />} />
      <Route path="/history" element={<Navigate replace to="/app/progress" />} />
      <Route path="/session/:id" element={<Redirect to={(p) => `/app/session/${p.id}`} />} />
      <Route path="/session/:id/report" element={<Redirect to={(p) => `/app/session/${p.id}/report`} />} />
      <Route path="/mock/:id" element={<Redirect to={(p) => `/app/mock/${p.id}`} />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </AuthProvider>
  )
}
