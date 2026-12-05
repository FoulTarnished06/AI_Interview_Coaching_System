import { useEffect, useRef } from 'react'
import Avatar, { PERSONAS, type Persona } from './Avatar'

export type InterviewerView = 'face' | 'voice'

/** Camera off: the interviewer's initial, with rings that pulse with the voice. */
export function VoiceOnly({ persona, level }: { persona: Persona; level?: React.RefObject<number> }) {
  const ringRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!level) return
    let frame = 0
    let smooth = 0
    const tick = () => {
      smooth += ((level.current ?? 0) - smooth) * 0.3
      ringRef.current?.style.setProperty('--voice', smooth.toFixed(3))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [level])
  return (
    <div className="voice-only" ref={ringRef} role="img" aria-label={`${PERSONAS[persona].name}, camera off`}>
      <span className="ring r1" aria-hidden="true" />
      <span className="ring r2" aria-hidden="true" />
      <span className="initial" aria-hidden="true">{PERSONAS[persona].name[0]}</span>
    </div>
  )
}

/** The interviewer as shown in a call tile: illustrated face or voice only. */
export default function Interviewer({ persona, view, level }: {
  persona: Persona
  view: InterviewerView
  level?: React.RefObject<number>
}) {
  return view === 'face'
    ? <div className="face-frame"><Avatar persona={persona} level={level} /></div>
    : <VoiceOnly persona={persona} level={level} />
}
