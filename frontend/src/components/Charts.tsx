import { useState } from 'react'
import { RUBRIC, type Rubric } from '../api'
import { useInView } from '../hooks'
import { useTip } from './Tooltip'

const LABEL: Record<Rubric, string> = {
  relevance: 'Relevance', correctness: 'Correctness', structure: 'Structure', depth: 'Depth', clarity: 'Clarity',
}

export function RadarChart({ now, before }: { now: Record<Rubric, number>; before?: Record<Rubric, number> }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.3)
  const { bind, node } = useTip()
  const cx = 160, cy = 150, R = 100
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / RUBRIC.length
    return [cx + Math.cos(a) * R * (v / 10), cy + Math.sin(a) * R * (v / 10)]
  }
  const poly = (vals: Record<Rubric, number>) => RUBRIC.map((k, i) => pt(i, vals[k] ?? 0).join(',')).join(' ')
  return (
    <div className={`chart${inView ? ' in' : ''}`} ref={ref} style={{ position: 'relative' }}>
      <svg viewBox="0 0 320 300" role="img" aria-label={`Skill scores: ${RUBRIC.map((k) => `${LABEL[k]} ${now[k]?.toFixed(1)}`).join(', ')}`}>
        {[2.5, 5, 7.5, 10].map((v) => (
          <polygon key={v} className="grid" points={RUBRIC.map((_, i) => pt(i, v).join(',')).join(' ')} />
        ))}
        {RUBRIC.map((k, i) => {
          const [x, y] = pt(i, 10)
          const [lx, ly] = pt(i, 12.6)
          return (
            <g key={k}>
              <line className="grid" x1={cx} y1={cy} x2={x} y2={y} />
              <text className="lbl" x={lx} y={ly + 4} textAnchor={Math.abs(lx - cx) < 5 ? 'middle' : lx > cx ? 'start' : 'end'}>{LABEL[k]}</text>
            </g>
          )
        })}
        {before && <polygon className="radar-area last" points={poly(before)} fill="none" stroke="var(--s2)" strokeDasharray="5 4" />}
        <polygon className="radar-area" points={poly(now)} fill="color-mix(in srgb, var(--s1) 14%, transparent)" stroke="var(--s1)" />
        {RUBRIC.map((k, i) => {
          const [x, y] = pt(i, now[k] ?? 0)
          const text = `${LABEL[k]}: ${(now[k] ?? 0).toFixed(1)}${before ? `, before ${(before[k] ?? 0).toFixed(1)}` : ''}`
          return (
            <g key={k}>
              <circle className="pt" cx={x} cy={y} r={4.5} />
              <circle className="hit" cx={x} cy={y} r={14} {...bind(ref, text)} />
            </g>
          )
        })}
      </svg>
      {before && (
        <div className="legend">
          <span><i style={{ background: 'var(--s1)' }} />This session</span>
          <span><i style={{ background: 'repeating-linear-gradient(90deg, var(--s2) 0 4px, transparent 4px 7px)' }} />Previous session</span>
        </div>
      )}
      {node}
    </div>
  )
}

export function LineChart({ points }: { points: { label: string; value: number; title: string }[] }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.3)
  const { bind, node } = useTip()
  const [hover, setHover] = useState<number | null>(null)
  const W = 460, x0 = 34, x1 = 440, y0 = 210, y1 = 14
  const n = points.length
  const x = (i: number) => (n === 1 ? (x0 + x1) / 2 : x0 + (i * (x1 - x0)) / (n - 1))
  const y = (v: number) => y0 - (v / 10) * (y0 - y1)
  const last = points[n - 1]
  return (
    <div className={`chart${inView ? ' in' : ''}`} ref={ref} style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} 250`} role="img" aria-label={`Average score by session: ${points.map((p) => `${p.label} ${p.value.toFixed(1)}`).join(', ')}`}>
        {[0, 2.5, 5, 7.5, 10].map((v) => (
          <g key={v}>
            <line className="grid" x1={x0} x2={x1} y1={y(v)} y2={y(v)} />
            <text className="lbl" x={x0 - 10} y={y(v) + 4} textAnchor="end">{v}</text>
          </g>
        ))}
        {points.map((p, i) => (
          <text key={i} className="lbl" x={x(i)} y={236} textAnchor="middle">{p.label}</text>
        ))}
        {hover !== null && <line className="cross" x1={x(hover)} x2={x(hover)} y1={y1} y2={y0} />}
        {n > 1 && <path className="line-path" d={points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ')} />}
        {points.map((p, i) => (
          <g key={i}>
            <circle className="pt" cx={x(i)} cy={y(p.value)} r={4.5} />
            <circle className="hit" cx={x(i)} cy={y(p.value)} r={16}
              {...bind(ref, `${p.title}: ${p.value.toFixed(1)} / 10`)}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
          </g>
        ))}
        {last && <text className="val" x={x(n - 1) - 8} y={y(last.value) - 14} textAnchor="end">{last.value.toFixed(1)}</text>}
      </svg>
      {node}
    </div>
  )
}
