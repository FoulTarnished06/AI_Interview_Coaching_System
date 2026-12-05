/** The illustrated interviewer. Blinks on its own; the mouth moves while `speaking`. */
export default function Avatar({ speaking = false, large = false }: { speaking?: boolean; large?: boolean }) {
  return (
    <div className={`portrait${large ? ' large' : ''}${speaking ? ' speaking' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 128 128" width="100%" height="100%">
        <path d="M14 128c4-26 22-38 50-38s46 12 50 38z" fill="var(--blazer)" />
        <path d="M50 92l14 18 14-18-6-4H56z" fill="var(--shirt)" />
        <rect x="55" y="74" width="18" height="20" rx="8" fill="var(--skin)" />
        <path d="M38 52c0-20 12-32 26-32s26 12 26 32c0 4 0 8-1 12H39c-1-4-1-8-1-12z" fill="var(--hair)" />
        <ellipse cx="64" cy="56" rx="21" ry="25" fill="var(--skin)" />
        <path d="M42 48c6-14 16-20 30-18 8 1 14 8 15 16-10-2-22-6-30-14-4 8-9 12-15 16z" fill="var(--hair)" />
        <g className="eyes">
          <ellipse cx="56" cy="57" rx="2.6" ry="3" fill="#2A1A17" />
          <ellipse cx="72" cy="57" rx="2.6" ry="3" fill="#2A1A17" />
        </g>
        <path d="M52 50q4-3 8 0M68 50q4-3 8 0" stroke="#2A1A17" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <ellipse className="mouth" cx="64" cy="69" rx="5" ry="2.4" fill="#7A2E3A" />
      </svg>
    </div>
  )
}
