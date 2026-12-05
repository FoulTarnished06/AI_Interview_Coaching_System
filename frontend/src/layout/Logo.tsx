import { Link } from 'react-router-dom'

export default function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link className="logo" to={to}>
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path d="M5 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 5v-5H8a3 3 0 0 1-3-3V7z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M10 11.5l2.5 2.5L18 9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Interview Coach
    </Link>
  )
}
