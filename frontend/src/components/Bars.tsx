import { useEffect, useRef } from 'react'
import { reducedMotion } from '../hooks'

/** A live level meter. Uses the analyser when given, otherwise a gentle idle wave. */
export default function Bars({ analyser, count = 48, idle = true }: {
  analyser?: React.RefObject<AnalyserNode | null>
  count?: number
  idle?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const bars = Array.from(ref.current?.children ?? []) as HTMLElement[]
    const data = new Uint8Array(128)
    let t = 0
    let frame = 0
    const draw = () => {
      t += 0.06
      const a = analyser?.current
      if (a) a.getByteFrequencyData(data)
      bars.forEach((b, i) => {
        const v = a
          ? data[Math.min(i + 2, data.length - 1)] / 255
          : idle
            ? (Math.sin(t + i * 0.45) * 0.5 + 0.5) * (Math.sin(t * 0.7 + i * 0.13) * 0.4 + 0.6)
            : 0.05
        b.style.height = `${6 + v * 50}px`
      })
      if (!reducedMotion()) frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [analyser, idle])
  return (
    <div className="bars" ref={ref} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <span key={i} />)}
    </div>
  )
}
