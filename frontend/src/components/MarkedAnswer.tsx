import { useState, type ReactNode } from 'react'
import type { Annotation, Answer } from '../api'
import { useInView } from '../hooks'

const KIND_LABEL = { strong: 'Keep', cut: 'Cut', vague: 'Prove it' } as const

/** Splits the answer into plain text and marked spans, numbered to match the margin notes. */
function renderMarked(text: string, annotations: Annotation[]): ReactNode[] {
  const out: ReactNode[] = []
  let pos = 0
  annotations.forEach((a, i) => {
    if (a.start < pos || a.end > text.length) return
    if (a.start > pos) out.push(text.slice(pos, a.start))
    out.push(
      <span key={i} className={`mk ${a.kind}`} style={{ transitionDelay: `${0.15 + i * 0.4}s` }}>
        {text.slice(a.start, a.end)}
        <sup>{i + 1}</sup>
      </span>,
    )
    pos = a.end
  })
  out.push(text.slice(pos))
  return out
}

export default function MarkedAnswer({ answer }: { answer: Answer }) {
  const [view, setView] = useState<'mine' | 'better'>('mine')
  const [ref, inView] = useInView<HTMLDivElement>(0.25)
  const notes = answer.feedback.annotations ?? []
  const hasBetter = Boolean(answer.feedback.improved_answer && !answer.feedback.improved_answer.startsWith('Demo mode'))

  return (
    <div ref={ref} className={inView ? 'drawn' : ''}>
      <div className="feedback-top">
        <h3 style={{ fontSize: 20 }}>{answer.source === 'voice' ? 'What you said' : 'Your answer'}, marked up</h3>
        {hasBetter && (
          <div className="toggle" role="group" aria-label="Which answer to show">
            <button type="button" aria-pressed={view === 'mine'} onClick={() => setView('mine')}>Your answer</button>
            <button type="button" aria-pressed={view === 'better'} onClick={() => setView('better')}>Coach's version</button>
          </div>
        )}
      </div>
      {view === 'mine' ? (
        <div className="sheet">
          <p className="text">{renderMarked(answer.text, notes)}</p>
          <div className="margin">
            {notes.length ? (
              notes.map((n, i) => (
                <p key={i} className={`note ${n.kind}`} style={{ transitionDelay: `${0.25 + i * 0.4}s` }}>
                  <b>{i + 1}</b>
                  {n.note || KIND_LABEL[n.kind]}
                </p>
              ))
            ) : (
              <p className="note">No marks on this one</p>
            )}
          </div>
        </div>
      ) : (
        <p className="better-text">{answer.feedback.improved_answer}</p>
      )}
    </div>
  )
}
