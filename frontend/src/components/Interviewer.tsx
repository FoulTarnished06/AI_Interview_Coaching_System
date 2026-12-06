import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { usePref } from '../hooks'
import Avatar, { PERSONAS, type Persona } from './Avatar'

/** How the interviewer appears: a blank profile picture (default), the illustration, or an AI photo. */
export type InterviewerView = 'blank' | 'illustrated' | 'photo'

export const VIEW_LABELS: Record<InterviewerView, { label: string; hint: string }> = {
  blank: { label: 'No picture', hint: 'A plain profile icon, like a call with the camera off' },
  illustrated: { label: 'Illustrated', hint: 'A drawn interviewer whose mouth moves with the voice' },
  photo: { label: 'AI photo', hint: 'A realistic portrait you generate or upload' },
}

export function useInterviewerView() {
  return usePref<InterviewerView>('interviewer-picture', 'blank')
}

/** Rings around the picture that grow with the loudness of the voice. */
function useVoiceRings(level?: React.RefObject<number>) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!level) return
    let frame = 0
    let smooth = 0
    const tick = () => {
      smooth += ((level.current ?? 0) - smooth) * 0.3
      ref.current?.style.setProperty('--voice', smooth.toFixed(3))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [level])
  return ref
}

function Silhouette() {
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      <circle cx="60" cy="46" r="22" fill="currentColor" />
      <path d="M18 112c4-24 21-38 42-38s38 14 42 38z" fill="currentColor" />
    </svg>
  )
}

/** The interviewer's picture, with voice rings. Falls back to the blank picture if a photo is missing. */
export default function Interviewer({ persona, view, level, photoVersion = 0, size = 'large' }: {
  persona: Persona
  view: InterviewerView
  level?: React.RefObject<number>
  photoVersion?: number
  size?: 'large' | 'small'
}) {
  const rings = useVoiceRings(level)
  const [photoFailed, setPhotoFailed] = useState(false)
  const [lastKey, setLastKey] = useState(`${persona}${photoVersion}`)
  if (lastKey !== `${persona}${photoVersion}`) {
    setLastKey(`${persona}${photoVersion}`)
    setPhotoFailed(false)
  }
  const shown: InterviewerView = view === 'photo' && photoFailed ? 'blank' : view
  const name = PERSONAS[persona].name

  return (
    <div className={`interviewer v-${shown} ${size}`} ref={rings} role="img"
      aria-label={shown === 'blank' ? `${name}, no picture` : `${name}, your interviewer`}>
      <span className="vring r1" aria-hidden="true" />
      <span className="vring r2" aria-hidden="true" />
      <div className="pfp">
        {shown === 'illustrated' && <Avatar persona={persona} level={level} />}
        {shown === 'photo' && (
          <img src={api.photoUrl(persona, photoVersion)} alt="" onError={() => setPhotoFailed(true)} draggable={false} />
        )}
        {shown === 'blank' && <Silhouette />}
      </div>
    </div>
  )
}
