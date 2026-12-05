import { useMemo } from 'react'

/** Short lines of encouragement, written for this app. */
const QUOTES = [
  'You have done harder things than this.',
  'Prepared beats perfect.',
  'Every answer you practise is one less surprise.',
  'Nerves mean you care. Use them.',
  'Say it out loud. Then say it better.',
  'Small steps every day add up.',
  'Your story is worth telling well.',
  'Breathe. Pause. Then answer.',
  'Confidence is built, not born.',
  'The interviewer wants you to do well.',
  'Practice turns panic into a plan.',
  'One good example beats ten adjectives.',
  'Progress, not perfection.',
  'You are allowed to take a second to think.',
  'Every expert was once a beginner.',
  'Rejection is redirection.',
  'Keep going. You are closer than you think.',
  'Start where you are. Use what you have.',
  'Be specific. Be honest. Be you.',
  'Mistakes in practice are free.',
  'Today’s effort is tomorrow’s ease.',
  'You only need one yes.',
  'Speak slowly. Smile once.',
  'Your future self will thank you.',
  'Know your story. Own your story.',
  'Hard work compounds.',
  'Courage is doing it while nervous.',
  'Show what you did, not just what you know.',
  'Every no is practice for the yes.',
  'Focus on the next question, not the last.',
  'The best answers are the ones you rehearsed.',
  'Doubt kills more dreams than failure does.',
  'You belong in that room.',
  'Discipline outlasts motivation.',
  'Make it a habit, not a hope.',
  'Clarity is a kind of confidence.',
  'Ten minutes today is ten minutes ahead.',
  'Learn from every answer.',
  'Calm is a skill. Practise it.',
  'Big goals, small daily steps.',
  'Results come from reps.',
  'Believe in the work you have done.',
  'Your best interview is still ahead.',
  'Tell them what changed because of you.',
  'Feedback is a gift. Open it.',
  'You are more ready than you feel.',
  'Turn “I think” into “I did”.',
  'Fall, learn, rise, repeat.',
  'Effort is never wasted.',
  'Stay curious. Stay kind. Stay ready.',
  'Great careers start with brave first steps.',
  'Numbers make stories believable.',
  'It is okay to say “let me think”.',
  'You are the expert on your own experience.',
  'Practice in private, shine in public.',
  'Patience and persistence win interviews.',
  'Make your answer worth remembering.',
  'Today you practise. Tomorrow you perform.',
  'Keep your answers short and your examples strong.',
  'Do it scared. Do it anyway.',
  'Growth begins at the edge of comfort.',
  'Your voice deserves to be heard.',
  'Every attempt makes the next one easier.',
  'Show up. Speak up. Level up.',
  'Preparation is quiet confidence.',
  'You can learn anything one step at a time.',
  'Stand tall. You earned this chance.',
  'The goal is better, not flawless.',
  'Dream big. Prepare bigger.',
  'Own the pause.',
]

const ROWS = 14

function shuffled<T>(items: T[], seed: number): T[] {
  const out = [...items]
  let s = seed * 9301 + 49297
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * A quiet layer of quotes drifting diagonally behind the page.
 * Each row gets its own shuffled slice and speed, so the same line rarely shows twice on screen.
 */
export default function QuoteBackdrop() {
  const rows = useMemo(
    () =>
      Array.from({ length: ROWS }, (_, r) => {
        const all = shuffled(QUOTES, r + 1)
        const line = all.slice(0, 12)
        return { line, duration: 150 + ((r * 37) % 90), offset: -((r * 53) % 100) }
      }),
    [],
  )
  return (
    <div className="quote-backdrop" aria-hidden="true">
      <div className="quote-plane">
        {rows.map((row, i) => (
          <div className="quote-row" key={i} style={{ animationDuration: `${row.duration}s`, animationDelay: `${row.offset}s` }}>
            {[...row.line, ...row.line].map((q, j) => (
              <span key={j} className={j % 5 === 2 ? 'hand' : undefined}>{q}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
