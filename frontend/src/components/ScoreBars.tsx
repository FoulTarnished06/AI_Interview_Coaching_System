import { RUBRIC, type Rubric } from '../api'

export function scoreTone(score: number): string {
  if (score >= 7.5) return 'good'
  if (score >= 5) return 'ok'
  return 'low'
}

export function ScoreBadge({ score }: { score: number }) {
  return <span className={`badge ${scoreTone(score)}`}>{score.toFixed(1)}</span>
}

export default function ScoreBars({ scores }: { scores: Record<Rubric, number> }) {
  return (
    <div className="bars">
      {RUBRIC.map((key) => {
        const value = scores[key] ?? 0
        return (
          <div className="bar-row" key={key}>
            <span className="bar-label">{key}</span>
            <div className="bar-track">
              <div className={`bar-fill ${scoreTone(value)}`} style={{ width: `${value * 10}%` }} />
            </div>
            <span className="bar-value">{value.toFixed(1)}</span>
          </div>
        )
      })}
    </div>
  )
}
