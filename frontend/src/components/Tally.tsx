import { RUBRIC, type Rubric } from '../api'

/** Five skills as a coach's tally: ten strokes each, filled up to the score. */
export default function Tally({ scores }: { scores: Record<Rubric, number> }) {
  return (
    <div className="tally" role="list" aria-label="Scores by skill">
      {RUBRIC.map((k) => {
        const v = scores[k] ?? 0
        return (
          <div className="r" role="listitem" key={k} aria-label={`${k} ${v.toFixed(1)} out of 10`}>
            <span>{k}</span>
            <span className="marks" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => <b key={i} className={i < Math.round(v) ? 'on' : ''} />)}
            </span>
            <span className="n">{v.toFixed(1)}</span>
          </div>
        )
      })}
    </div>
  )
}
