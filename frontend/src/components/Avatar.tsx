import { useEffect, useId, useRef } from 'react'
import { reducedMotion } from '../hooks'

export type Persona = 'asha' | 'arjun'

export const PERSONAS: Record<Persona, { name: string; pronoun: string; role: string }> = {
  asha: { name: 'Asha', pronoun: 'her', role: 'Hiring manager' },
  arjun: { name: 'Arjun', pronoun: 'his', role: 'Senior engineer' },
}

interface Look {
  skin: string
  skinShade: string
  skinLight: string
  hair: string
  hairLight: string
  lip: string
  iris: string
  jacket: string
  jacketShade: string
  shirt: string
}

const LOOKS: Record<Persona, Look> = {
  asha: {
    skin: '#C98E6C', skinShade: '#A86F51', skinLight: '#DDA684',
    hair: '#241614', hairLight: '#4A2E26', lip: '#A2525C', iris: '#4B2E1F',
    jacket: '#7E2B4D', jacketShade: '#5E1E39', shirt: '#F4ECE4',
  },
  arjun: {
    skin: '#B47C5A', skinShade: '#8F5C40', skinLight: '#C99372',
    hair: '#1C1311', hairLight: '#3A2620', lip: '#8D5549', iris: '#3A2418',
    jacket: '#2F3646', jacketShade: '#21262F', shirt: '#EEF1F4',
  },
}

/**
 * An illustrated interviewer. Blinks, breathes and moves slightly on its own.
 * The mouth opens with `level` (0 to 1), read every frame, so it follows the real voice.
 */
export default function Avatar({ persona = 'asha', level, still = false }: {
  persona?: Persona
  level?: React.RefObject<number>
  still?: boolean
}) {
  const uid = useId().replace(/:/g, '')
  const mouthRef = useRef<SVGEllipseElement>(null)
  const lowerLipRef = useRef<SVGPathElement>(null)
  const teethRef = useRef<SVGPathElement>(null)
  const c = LOOKS[persona]
  const id = (s: string) => `${uid}-${s}`

  useEffect(() => {
    if (!level) return
    let frame = 0
    let smooth = 0
    const tick = () => {
      const target = Math.min(1, Math.max(0, level.current ?? 0))
      smooth += (target - smooth) * 0.45
      const open = smooth < 0.04 ? 0 : smooth
      mouthRef.current?.setAttribute('ry', String(0.6 + open * 8))
      lowerLipRef.current?.setAttribute('transform', `translate(0 ${open * 7})`)
      teethRef.current?.setAttribute('opacity', String(Math.min(1, open * 3)))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [level])

  const isAsha = persona === 'asha'
  const animate = !still && !reducedMotion()

  return (
    <svg className={`avatar${animate ? ' alive' : ''}`} viewBox="0 0 300 300" width="100%" height="100%" role="img"
      aria-label={`${PERSONAS[persona].name}, your interviewer`}>
      <defs>
        <radialGradient id={id('skin')} cx="46%" cy="40%" r="62%">
          <stop offset="0%" stopColor={c.skinLight} />
          <stop offset="62%" stopColor={c.skin} />
          <stop offset="100%" stopColor={c.skinShade} />
        </radialGradient>
        <linearGradient id={id('neck')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.skinShade} />
          <stop offset="45%" stopColor={c.skin} />
        </linearGradient>
        <linearGradient id={id('hair')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c.hairLight} />
          <stop offset="55%" stopColor={c.hair} />
        </linearGradient>
        <linearGradient id={id('jacket')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.jacket} />
          <stop offset="100%" stopColor={c.jacketShade} />
        </linearGradient>
        <radialGradient id={id('iris')} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#8A5A3C" />
          <stop offset="100%" stopColor={c.iris} />
        </radialGradient>
        <clipPath id={id('eyeL')}><path d="M115 131 C121 124.5 135 124.5 141 131 C135 136 121 136 115 131 Z" /></clipPath>
        <clipPath id={id('eyeR')}><path d="M159 131 C165 124.5 179 124.5 185 131 C179 136 165 136 159 131 Z" /></clipPath>
      </defs>

      {/* Body: breathes */}
      <g className="av-body">
        <path d="M30 300 C34 254 74 232 122 226 L150 252 L178 226 C226 232 266 254 270 300 Z" fill={`url(#${id('jacket')})`} />
        <path d="M122 226 L150 268 L178 226 L170 221 L150 246 L130 221 Z" fill={c.shirt} />
        <path d="M122 226 L138 262 L126 300 L104 300 L112 252 Z" fill={c.jacketShade} opacity="0.55" />
        <path d="M178 226 L162 262 L174 300 L196 300 L188 252 Z" fill={c.jacketShade} opacity="0.55" />
        {!isAsha && <path d="M150 246 L144 254 L150 300 L156 254 Z" fill={c.shirt} opacity="0.9" />}
        {isAsha && <circle cx="150" cy="258" r="2.6" fill="#D7B46A" />}
      </g>

      {/* Head: sways a little */}
      <g className="av-head">
        {/* Hair behind the head */}
        {isAsha ? (
          <path d="M150 42 C104 42 84 78 88 126 C90 162 84 198 92 226 C98 244 116 252 130 244 C120 222 116 196 116 168 L184 168 C184 196 180 222 170 244 C184 252 202 244 208 226 C216 198 210 162 212 126 C216 78 196 42 150 42 Z" fill={c.hair} />
        ) : null}

        {/* Neck */}
        <path d="M130 186 C130 206 128 222 122 228 C134 240 166 240 178 228 C172 222 170 206 170 186 Z" fill={`url(#${id('neck')})`} />

        {/* Ears */}
        {!isAsha && (
          <>
            <ellipse cx="100" cy="134" rx="9" ry="15" fill={c.skinShade} />
            <ellipse cx="200" cy="134" rx="9" ry="15" fill={c.skinShade} />
            <path d="M99 128 C96 133 97 139 100 142" stroke={c.skin} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.6" />
            <path d="M201 128 C204 133 203 139 200 142" stroke={c.skin} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.6" />
          </>
        )}

        {/* Face */}
        <path d={isAsha
          ? 'M150 64 C118 64 101 90 101 126 C101 154 109 178 124 193 C134 203 142 208 150 208 C158 208 166 203 176 193 C191 178 199 154 199 126 C199 90 182 64 150 64 Z'
          : 'M150 62 C115 62 99 90 99 126 C99 156 106 180 121 196 C131 206 141 211 150 211 C159 211 169 206 179 196 C194 180 201 156 201 126 C201 90 185 62 150 62 Z'}
          fill={`url(#${id('skin')})`} />
        {!isAsha && <path d="M108 160 C112 186 128 206 150 208 C172 206 188 186 192 160 C188 178 172 196 150 198 C128 196 112 178 108 160 Z" fill={c.hair} opacity="0.13" />}

        <path d="M106 150 C112 168 122 180 134 188" stroke={c.skinShade} strokeWidth="6" fill="none" opacity="0.14" strokeLinecap="round" />
        <path d="M194 150 C188 168 178 180 166 188" stroke={c.skinShade} strokeWidth="6" fill="none" opacity="0.14" strokeLinecap="round" />
        {/* Cheeks */}
        <ellipse cx="124" cy="158" rx="13" ry="8" fill="#D9707A" opacity={isAsha ? 0.18 : 0.08} />
        <ellipse cx="176" cy="158" rx="13" ry="8" fill="#D9707A" opacity={isAsha ? 0.18 : 0.08} />

        {/* Eyebrows */}
        {isAsha ? (
          <>
            <path d="M112 116 C119 109 132 108 141 112" stroke={c.hair} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M159 112 C168 108 181 109 188 116" stroke={c.hair} strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M109 114 C118 108 133 107 144 111" stroke={c.hair} strokeWidth="4.2" fill="none" strokeLinecap="round" />
            <path d="M156 111 C167 107 182 108 191 114" stroke={c.hair} strokeWidth="4.2" fill="none" strokeLinecap="round" />
          </>
        )}

        {/* Eyes: blink */}
        <g className="av-eyes">
          {([['L', 128], ['R', 172]] as const).map(([side, x]) => (
            <g key={side}>
              <path d={side === 'L' ? 'M115 131 C121 124.5 135 124.5 141 131 C135 136 121 136 115 131 Z' : 'M159 131 C165 124.5 179 124.5 185 131 C179 136 165 136 159 131 Z'} fill="#F2E8E0" />
              <g clipPath={`url(#${id(`eye${side}`)})`}>
                <circle cx={x} cy="130.2" r="5.8" fill={`url(#${id('iris')})`} />
                <circle cx={x} cy="130.2" r="2.6" fill="#140B08" />
                <circle cx={x + 1.8} cy="128.2" r="1.4" fill="#FFFFFF" opacity="0.85" />
              </g>
              <path d={side === 'L' ? 'M114.5 130.8 C121 123.5 135 123.5 141.5 130.5' : 'M158.5 130.5 C165 123.5 179 123.5 185.5 130.8'} stroke="#2A1915" strokeWidth={isAsha ? 1.9 : 1.6} fill="none" strokeLinecap="round" />
              {isAsha && <path d={side === 'L' ? 'M114.5 130.8 L112 129' : 'M185.5 130.8 L188 129'} stroke="#2A1915" strokeWidth="1.4" strokeLinecap="round" />}
              <path d={side === 'L' ? 'M116 126 C122 121 134 121 140 125' : 'M160 125 C166 121 178 121 184 126'} stroke={c.skinShade} strokeWidth="1.3" fill="none" opacity="0.55" strokeLinecap="round" />
              <path d={side === 'L' ? 'M116 136 C122 139 134 139 140 135.5' : 'M160 135.5 C166 139 178 139 184 136'} stroke={c.skinShade} strokeWidth="1.2" fill="none" opacity="0.7" />
            </g>
          ))}
        </g>

        {/* Nose */}
        <path d="M148 134 C147 146 143 157 140 163" stroke={c.skinShade} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.75" />
        <path d="M139 164 C143 170 157 170 161 164" stroke={c.skinShade} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <ellipse cx="144" cy="166" rx="2.4" ry="1.5" fill="#5A3324" opacity="0.6" />
        <ellipse cx="156" cy="166" rx="2.4" ry="1.5" fill="#5A3324" opacity="0.6" />
        <ellipse cx="152" cy="156" rx="3" ry="5" fill={c.skinLight} opacity="0.45" />

        {/* Mouth: opens with the voice */}
        <ellipse ref={mouthRef} cx="150" cy="184" rx="12.5" ry="0.6" fill="#3E171C" />
        <path ref={teethRef} d="M140 182.5 C146 184.5 154 184.5 160 182.5 L159 185.5 C153 186.8 147 186.8 141 185.5 Z" fill="#F7F1EA" opacity="0" />
        <path d="M133 183 C139 178 145 178.5 150 180.5 C155 178.5 161 178 167 183 C160 185 140 185 133 183 Z" fill={c.lip} />
        <path ref={lowerLipRef} d="M135 184 C141 192.5 159 192.5 165 184 C158 186.5 142 186.5 135 184 Z" fill={c.lip} />
        <path d="M131 182.5 C133 183.5 134 184.5 134.5 185.5 M169 182.5 C167 183.5 166 184.5 165.5 185.5" stroke={c.skinShade} strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.7" />
        <path d="M144 188.5 C148 189.5 152 189.5 156 188.5" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.25" fill="none" strokeLinecap="round" />

        {/* Hair in front */}
        {isAsha ? (
          <>
            <path d="M99 128 C95 86 120 56 156 56 C190 56 207 84 203 122 C196 100 182 86 164 82 C150 98 126 110 102 122 Z" fill={`url(#${id('hair')})`} />
            <path d="M164 82 C176 92 190 104 203 122 C204 106 200 92 192 80 Z" fill={c.hair} />
            <path d="M95 112 C92 140 96 166 108 184 C111 164 110 142 113 118 Z" fill={c.hair} />
            <path d="M205 112 C208 140 204 166 192 184 C189 164 190 142 187 118 Z" fill={c.hair} />
            <path d="M118 84 C132 74 150 70 168 72" stroke={c.hairLight} strokeWidth="2" fill="none" opacity="0.7" strokeLinecap="round" />
            <path d="M108 104 C122 96 138 90 154 84" stroke={c.hairLight} strokeWidth="1.6" fill="none" opacity="0.5" strokeLinecap="round" />
            <circle cx="104" cy="160" r="2.6" fill="#D7B46A" />
            <circle cx="196" cy="160" r="2.6" fill="#D7B46A" />
          </>
        ) : (
          <>
            <path d="M98 116 C92 76 118 44 156 46 C192 46 210 72 204 114 C201 102 196 94 190 90 C176 82 158 80 140 86 C122 91 106 100 98 116 Z" fill={`url(#${id('hair')})`} />
            <path d="M138 88 C148 76 166 70 186 74" stroke={c.hairLight} strokeWidth="2" fill="none" opacity="0.7" strokeLinecap="round" />
            <path d="M120 86 C126 78 134 72 144 68" stroke={c.hairLight} strokeWidth="1.6" fill="none" opacity="0.55" strokeLinecap="round" />

          </>
        )}
      </g>
    </svg>
  )
}
