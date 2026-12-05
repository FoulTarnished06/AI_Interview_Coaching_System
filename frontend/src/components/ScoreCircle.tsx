/** A score written by hand and circled, the circle drawing on when `drawn`. */
export default function ScoreCircle({ score, drawn = true, small = false }: { score: number; drawn?: boolean; small?: boolean }) {
  return (
    <div className={`circle${small ? ' small' : ''}${drawn ? ' drawn' : ''}`} role="img" aria-label={`Score ${score.toFixed(1)} out of 10`}>
      <svg viewBox="0 0 112 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M60 6C28 4 6 22 8 50s26 44 54 42 44-20 42-46S82 2 52 8" />
      </svg>
      {score.toFixed(1)}
      <small>/10</small>
    </div>
  )
}
