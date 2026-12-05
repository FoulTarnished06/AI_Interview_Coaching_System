import { useCallback, useEffect, useRef, useState } from 'react'

export type Theme = 'linen' | 'evening'

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setThemeState] = useState<Theme>(
    () => (document.documentElement.dataset.theme as Theme) || 'linen',
  )
  const setTheme = useCallback((t: Theme) => {
    document.documentElement.dataset.theme = t
    try {
      localStorage.setItem('coach-theme', t)
    } catch {
      /* storage can be blocked; the theme still applies for this visit */
    }
    setThemeState(t)
  }, [])
  return [theme, setTheme]
}

/** Turns true once the element scrolls into view, for one-time draw-on animations.
 *  Works even when the element appears after the first render (for example after loading). */
export function useInView<T extends Element>(threshold = 0.3): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const observed = useRef<Element | null>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || inView || observed.current === el) return
    observed.current = el
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          obs.disconnect()
        }
      },
      { threshold },
    )
    obs.observe(el)
    return () => {
      obs.disconnect()
      observed.current = null
    }
  })
  return [ref, inView]
}

/** Counts up to a number once `run` turns true. */
export function useCountUp(target: number, run: boolean, ms = 1400) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!run) return
    if (reducedMotion()) {
      setValue(target)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms)
      setValue(target * (1 - Math.pow(1 - p, 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, run, ms])
  return value
}

/** Microphone recording with a live level meter. */
export function useRecorder() {
  const [state, setState] = useState<'idle' | 'recording' | 'error'>('idle')
  const [error, setError] = useState('')
  const [seconds, setSeconds] = useState(0)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | undefined>(undefined)
  const ctxRef = useRef<AudioContext | null>(null)

  const cleanup = useCallback(() => {
    window.clearInterval(timerRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    analyserRef.current = null
    void ctxRef.current?.close()
    ctxRef.current = null
  }, [])

  useEffect(() => cleanup, [cleanup])

  const start = useCallback(async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      streamRef.current = stream
      const ctx = new AudioContext()
      ctxRef.current = ctx
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      ctx.createMediaStreamSource(stream).connect(analyser)
      analyserRef.current = analyser

      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data)
      recorder.start(250)
      recorderRef.current = recorder
      setSeconds(0)
      const began = Date.now()
      timerRef.current = window.setInterval(() => setSeconds(Math.floor((Date.now() - began) / 1000)), 250)
      setState('recording')
    } catch {
      setError('Your microphone is blocked or missing. Allow microphone access in the browser, then try again.')
      setState('error')
    }
  }, [])

  const stop = useCallback(
    () =>
      new Promise<Blob | null>((resolve) => {
        const recorder = recorderRef.current
        if (!recorder || recorder.state === 'inactive') {
          cleanup()
          setState('idle')
          resolve(null)
          return
        }
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
          cleanup()
          setState('idle')
          resolve(blob)
        }
        recorder.stop()
      }),
    [cleanup],
  )

  return { state, error, seconds, analyserRef, start, stop }
}

export const formatTime = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Small saved preferences, such as the chosen interviewer. */
export function usePref<T extends string>(name: string, fallback: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      return (localStorage.getItem(`coach-${name}`) as T) || fallback
    } catch {
      return fallback
    }
  })
  const set = useCallback((v: T) => {
    try {
      localStorage.setItem(`coach-${name}`, v)
    } catch {
      /* not saved, still used for this visit */
    }
    setValue(v)
  }, [name])
  return [value, set]
}
