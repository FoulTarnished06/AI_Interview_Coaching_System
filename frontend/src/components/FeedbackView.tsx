import type { Answer } from '../api'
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
