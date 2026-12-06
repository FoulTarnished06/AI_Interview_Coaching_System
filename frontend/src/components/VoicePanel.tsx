import type { VoiceMetrics } from '../api'
import { useCountUp, useInView } from '../hooks'
import { useTip } from './Tooltip'

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

export function VoiceTimeline({ m }: { m: VoiceMetrics }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.3)
  const { bind, node } = useTip()
  const total = Math.max(m.duration_sec, 1)
  const pct = (s: number) => `${(s / total) * 100}%`

  // Speech blocks are the spaces between long pauses.
  const blocks: [number, number][] = []
  let cursor = 0
  for (const p of m.pauses) {
    blocks.push([cursor, p.start])
    cursor = p.end
  }
  blocks.push([cursor, total])

  return (
    <div className={`panel${inView ? ' in' : ''}`} ref={ref}>
      <h3>How your answer flowed</h3>
      <p className="sub">Hover the red dots and striped gaps to see what happened.</p>
      <div className="timeline">
        {blocks.map(([a, b], i) => (
          <div key={`s${i}`} className="speech" style={{ left: pct(a), width: `calc(${pct(Math.max(b - a, 0))} - 2px)` }} />
        ))}
        {m.pauses.map((p, i) => (
          <div key={`p${i}`} className="gap" style={{ left: pct(p.start), width: pct(p.end - p.start) }}
            {...bind(ref, `${(p.end - p.start).toFixed(1)} second pause at ${fmt(p.start)}`)} />
        ))}
        {m.fillers.map((f, i) => (
          <div key={`f${i}`} className={`filler${f.kind === 'sound' ? ' sound' : ''}`} style={{ left: pct(f.start), transitionDelay: `${0.3 + i * 0.12}s` }}
            {...bind(ref, f.kind === 'sound' ? `Hesitation sound (um or uh) at ${fmt(f.start)}` : `"${f.word}" at ${fmt(f.start)}`)} />
        ))}
      </div>
      <div className="axis"><span>0:00</span><span>{fmt(total / 2)}</span><span>{fmt(total)}</span></div>
      <div className="legend">
        <span><i style={{ background: 'color-mix(in srgb, var(--accent) 22%, var(--surface))' }} />Speaking</span>
        <span><i style={{ background: 'repeating-linear-gradient(135deg, color-mix(in srgb, var(--pen) 45%, transparent) 0 3px, transparent 3px 7px)' }} />Long pause</span>
        <span><i style={{ background: 'var(--pen)', borderRadius: '50%', width: 10 }} />Filler word</span>
      </div>
      <div className="voice-facts">
        <span className="fact"><b>{m.filler_count}</b> filler words</span>
        <span className="fact"><b>{m.pauses.length}</b> long pauses</span>
        <span className="fact">Voice <b>{m.pitch_label}</b></span>
        <span className="fact">Delivery <b>{m.voice_score.toFixed(1)}</b> / 10</span>
      </div>
      <div className="coach-tips">
        {m.tips.map((t, i) => <p key={i}>{t}</p>)}
      </div>
      {node}
    </div>
  )
}

/** Pace gauge from 60 to 220 words per minute, with the comfortable 120-160 band. */
export function PaceGauge({ wpm }: { wpm: number }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.3)
  const shown = Math.round(useCountUp(wpm, inView))
  const clamped = Math.min(220, Math.max(60, wpm))
  const angle = ((clamped - 60) / 160) * 180 - 90
  const verdict = wpm < 120 ? 'A little slow' : wpm > 160 ? 'A little fast' : 'Comfortable pace'
  return (
    <div className={`panel gauge${inView ? ' in' : ''}`} ref={ref}>
      <div style={{ width: '100%' }}>
        <h3>Speaking pace</h3>
        <p className="sub">Comfortable is 120 to 160 words per minute.</p>
      </div>
      <svg viewBox="0 0 260 150" role="img" aria-label={`${wpm} words per minute. ${verdict}.`}>
        <path d="M20 130 A110 110 0 0 1 240 130" fill="none" stroke="var(--line)" strokeWidth="16" strokeLinecap="round" />
        <path d="M87.9 28.4 A110 110 0 0 1 172.1 28.4" fill="none" stroke="color-mix(in srgb, var(--good) 60%, transparent)" strokeWidth="16" />
        <text x="14" y="150" fill="var(--ink-2)" fontSize="12">60</text>
        <text x="226" y="150" fill="var(--ink-2)" fontSize="12">220</text>
        <g className="needle" style={{ ['--angle' as string]: `${angle}deg` }}>
          <line x1="130" y1="130" x2="130" y2="36" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="130" cy="130" r="8" fill="var(--ink)" />
        </g>
      </svg>
      <p className="read"><strong>{shown}</strong> <span className="muted">words per minute</span></p>
      <p className="muted" style={{ marginTop: 4 }}>{verdict}</p>
    </div>
  )
}
