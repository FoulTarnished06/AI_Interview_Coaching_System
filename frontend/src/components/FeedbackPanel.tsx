import type { Answer } from '../api'
import ScoreBars, { ScoreBadge } from './ScoreBars'

function List({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  if (!items.length) return null
  return (
    <div className={`fb-list ${tone}`}>
      <h4>{title}</h4>
      <ul>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

export default function FeedbackPanel({ answer }: { answer: Answer }) {
  const { feedback } = answer
  return (
    <section className="feedback">
      <div className="feedback-head">
        <h3>Feedback</h3>
        <div className="overall">
          Overall <ScoreBadge score={answer.overall_score} /> <span className="muted">/ 10</span>
        </div>
      </div>
      <ScoreBars scores={answer.scores} />
      <div className="fb-grid">
        <List title="What went well" items={feedback.strengths} tone="good" />
        <List title="Work on this" items={feedback.improvements} tone="low" />
        <List title="Points you missed" items={feedback.missed_points} tone="ok" />
      </div>
      {feedback.improved_answer && (
        <details className="improved">
          <summary>See a stronger version of your answer</summary>
          <p>{feedback.improved_answer}</p>
        </details>
      )}
    </section>
  )
}
