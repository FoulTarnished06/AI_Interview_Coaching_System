/** A framed panel on grid paper, with small crosshair marks in its corners. */
export default function Frame({ children, className = '', grid = true }: {
  children: React.ReactNode
  className?: string
  grid?: boolean
}) {
  return (
    <div className={`frame${grid ? ' gridded' : ''} ${className}`}>
      <i className="cross tl" aria-hidden="true" />
      <i className="cross tr" aria-hidden="true" />
      <i className="cross bl" aria-hidden="true" />
      <i className="cross br" aria-hidden="true" />
      {children}
    </div>
  )
}

/** A small mono label with a square marker, like "01 / PROCESS". */
export function Label({ children, live = false }: { children: React.ReactNode; live?: boolean }) {
  return <p className={`label${live ? ' live' : ''}`}><span className="sq" aria-hidden="true" />{children}</p>
}
