import { useTheme } from '../hooks'

export default function ThemeToggle() {
  const [theme, setTheme] = useTheme()
  return (
    <div className="theme-toggle" role="group" aria-label="Colour theme">
      <button type="button" aria-label="Linen, light theme" aria-pressed={theme === 'linen'} onClick={() => setTheme('linen')}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        <span>Linen</span>
      </button>
      <button type="button" aria-label="Evening, dark theme" aria-pressed={theme === 'evening'} onClick={() => setTheme('evening')}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>
        <span>Evening</span>
      </button>
    </div>
  )
}
