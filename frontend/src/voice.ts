import { useCallback, useEffect, useRef, useState } from 'react'
import type { Persona } from './components/Avatar'

/**
 * The interviewer's voice. Asks the backend for a natural voice (OpenAI or the free
 * local Kokoro voice) and falls back to the browser's most natural voice.
 * `level` (0 to 1) follows the loudness of the sound, for lip sync.
 */

const audioCache = new Map<string, Promise<string | null>>()
const key = (text: string, persona: Persona) => `${persona}|${text}`

function fetchAudio(text: string, persona: Persona): Promise<string | null> {
  const k = key(text, persona)
  let p = audioCache.get(k)
  if (!p) {
    p = fetch('/api/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, persona }),
    })
      .then(async (res) => (res.ok ? URL.createObjectURL(await res.blob()) : null))
      .catch(() => null)
    audioCache.set(k, p)
    // Forget failures so a later attempt can try again.
    void p.then((url) => { if (!url) audioCache.delete(k) })
  }
  return p
}

/** Fetch lines ahead of time, one after another, so the interview never waits. */
export async function prefetchLines(lines: string[], persona: Persona) {
  for (const line of lines) await fetchAudio(line, persona)
}

function browserVoice(persona: Persona): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'))
  const natural = voices.filter((v) => /natural|neural|online/i.test(v.name))
  const wantFemale = persona === 'asha'
  const gendered = (list: SpeechSynthesisVoice[]) =>
    list.find((v) => (wantFemale ? /female|aria|jenny|sonia|neerja|zira|samantha/i : /male|guy|ryan|prabhat|david|daniel/i).test(v.name) && !(wantFemale ? false : /female/i.test(v.name)))
  return gendered(natural) ?? natural[0] ?? gendered(voices) ?? voices[0]
}

export function useInterviewerVoice(persona: Persona) {
  const level = useRef(0)
  const [speaking, setSpeaking] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const frameRef = useRef(0)
  const cancelRef = useRef<(() => void) | null>(null)

  const stop = useCallback(() => {
    cancelRef.current?.()
    cancelRef.current = null
  }, [])

  useEffect(() => () => {
    stop()
    void ctxRef.current?.close()
  }, [stop])

  const speak = useCallback(
    (text: string) =>
      new Promise<void>((resolve) => {
        stop()
        setSpeaking(true) // counts as speaking while the audio loads, so buttons react at once
        let finished = false
        const finish = () => {
          if (finished) return
          finished = true
          cancelAnimationFrame(frameRef.current)
          level.current = 0
          setSpeaking(false)
          resolve()
        }

        const speakWithBrowser = () => {
          if (typeof speechSynthesis === 'undefined') {
            window.setTimeout(finish, 1500 + text.split(' ').length * 380)
            return
          }
          speechSynthesis.cancel()
          const u = new SpeechSynthesisUtterance(text)
          const v = browserVoice(persona)
          if (v) u.voice = v
          u.rate = 0.97
          const start = performance.now()
          const wobble = () => {
            const t = (performance.now() - start) / 1000
            level.current = Math.abs(Math.sin(t * 11)) * (0.55 + 0.45 * Math.abs(Math.sin(t * 2.3)))
            frameRef.current = requestAnimationFrame(wobble)
          }
          u.onstart = () => { setSpeaking(true); wobble() }
          u.onend = u.onerror = finish
          speechSynthesis.speak(u)
          cancelRef.current = () => { speechSynthesis.cancel(); finish() }
          // Some browsers never fire onend; never hang the interview.
          window.setTimeout(finish, 8000 + text.split(' ').length * 600)
        }

        cancelRef.current = finish
        void fetchAudio(text, persona).then((url) => {
          if (finished) return
          if (!url) return speakWithBrowser()
          const audio = new Audio(url)
          audioRef.current = audio
          try {
            ctxRef.current ??= new AudioContext()
            const ctx = ctxRef.current
            void ctx.resume()
            const analyser = ctx.createAnalyser()
            analyser.fftSize = 512
            ctx.createMediaElementSource(audio).connect(analyser)
            analyser.connect(ctx.destination)
            const data = new Uint8Array(analyser.fftSize)
            const meter = () => {
              analyser.getByteTimeDomainData(data)
              let sum = 0
              for (const d of data) sum += ((d - 128) / 128) ** 2
              level.current = Math.min(1, Math.sqrt(sum / data.length) * 5.5)
              frameRef.current = requestAnimationFrame(meter)
            }
            audio.onplay = () => { setSpeaking(true); meter() }
          } catch {
            audio.onplay = () => setSpeaking(true)
          }
          audio.onended = audio.onerror = finish
          cancelRef.current = () => { audio.pause(); finish() }
          audio.play().catch(() => speakWithBrowser())
        })
      }),
    [persona, stop],
  )

  return { speak, stop, speaking, level }
}
