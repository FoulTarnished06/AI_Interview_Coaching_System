import { RUBRIC, type Answer } from '../api'
import { useInView } from '../hooks'
import MarkedAnswer from './MarkedAnswer'
import ScoreCircle from './ScoreCircle'
import Tally from './Tally'
import { PaceGauge, VoiceTimeline } from './VoicePanel'

function headline(score: number) {
  if (score >= 8) return 'Strong answer. Polish the details.'
  if (score >= 6.5) return 'Good answer. Finish it properly.'
  if (score >= 5) return 'A fair start. Add substance.'
  return 'This one needs another go.'
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div>
      <h4>{title}</h4>
      <ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </div>
  )
}

function Comparison({ answer }: { answer: Answer }) {
  const prev = answer.feedback.previous_attempt
  if (!prev) return null
  const delta = answer.overall_score - prev.overall_score
  const sign = (d: number) => (d > 0.05 ? 'up' : d < -0.05 ? 'down' : 'same')
  const fmt = (d: number) => (Math.abs(d) < 0.05 ? 'same' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`)
  return (
    <section className={`compare ${sign(delta)}`} aria-label="Compared with your last try">
      <div className="compare-head">
        <p className="compare-title">Compared with your last try</p>
        <p className="compare-score">
          <span className="old">{prev.overall_score.toFixed(1)}</span>
          <span aria-hidden="true"> → </span>
          <span className="new">{answer.overall_score.toFixed(1)}</span>
          <span className={`delta ${sign(delta)}`}>{fmt(delta)}</span>
        </p>
      </div>
      <ul className="compare-skills">
        {RUBRIC.map((k) => {
          const d = (answer.scores[k] ?? 0) - (prev.scores[k] ?? 0)
          return (
            <li key={k} className={sign(d)}>
              <span className="cap">{k}</span>
              <span>{(prev.scores[k] ?? 0).toFixed(1)} → {(answer.scores[k] ?? 0).toFixed(1)}</span>
              <span className={`delta ${sign(d)}`}>{fmt(d)}</span>
            </li>
          )
        })}
      </ul>
      <p className="hand compare-note">
        {delta > 0.05 ? 'Better. Keep what changed.' : delta < -0.05 ? 'Lower this time. Compare the marks below.' : 'About the same. Try one specific change.'}
      </p>
    </section>
  )
}

export default function FeedbackView({ answer }: { answer: Answer }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.4)
  const { feedback } = answer
  return (
    <div className="feedback">
      <section className="feedback-sheet">
        <MarkedAnswer answer={answer} />
        <div className="score-row" ref={ref}>
          <ScoreCircle score={answer.overall_score} drawn={inView} />
          <div style={{ flex: '1 1 260px', maxWidth: '44ch' }}>
            <p style={{ fontWeight: 600, fontSize: 20, marginBottom: 4 }}>{headline(answer.overall_score)}</p>
            <p className="muted">{feedback.improvements[0] ?? feedback.strengths[0] ?? ''}</p>
          </div>
          <Tally scores={answer.scores} />
        </div>
      </section>

      <Comparison answer={answer} />

      {answer.voice_metrics && (
        <div className="two-col" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
          <VoiceTimeline m={answer.voice_metrics} />
          <PaceGauge wpm={answer.voice_metrics.wpm} />
        </div>
      )}

      <section className="panel lists">
        <List title="What went well" items={feedback.strengths} />
        <List title="Work on this" items={feedback.improvements} />
        <List title="Points you missed" items={feedback.missed_points} />
      </section>
    </div>
  )
}
