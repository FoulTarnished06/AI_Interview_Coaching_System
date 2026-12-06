import Bars from './Bars'

export const STEPS = [
  { n: '01', title: 'Set up', body: 'Pick the role, the company style, the round and the difficulty in one sentence.', art: 'setup' },
  { n: '02', title: 'Answer', body: 'Speak your answer out loud, or type it. The interviewer can read each question to you.', art: 'answer' },
  { n: '03', title: 'Get marked up', body: 'The coach marks your own words: what to keep, what to cut and what to prove.', art: 'marks' },
  { n: '04', title: 'Improve', body: 'See your scores by skill, your pace and filler words, and what to practise next.', art: 'improve' },
] as const

export function StepArt({ kind }: { kind: (typeof STEPS)[number]['art'] }) {
  if (kind === 'setup') return (
    <div className="art-card">
      <p className="art-title">New practice</p>
      <p className="art-sentence">I'm interviewing for <b>Data Science</b> at <b>Amazon</b>, in a <b>behavioural</b> round.</p>
      <span className="art-btn">Start practice</span>
    </div>
  )
  if (kind === 'answer') return (
    <div className="art-card center">
      <span className="art-mic" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
      </span>
      <Bars count={26} />
      <p className="art-time">00:42</p>
    </div>
  )
  if (kind === 'marks') return (
    <div className="art-card">
      <p className="art-lines"><mark>we needed joins</mark> and <s>um, basically</s> compared both. <u>Query time fell 40%.</u></p>
      <p className="hand art-note">Why did joins matter?</p>
    </div>
  )
  return (
    <div className="art-card improve">
      <div className="art-ring"><span>7.8</span></div>
      <div className="art-bars">{[90, 76, 64, 52, 70].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}</div>
    </div>
  )
}
