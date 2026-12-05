import { useState } from 'react'

export interface TipState {
  text: string
  x: number
  y: number
}

/** Shared tooltip state: `show` positions it relative to a container. */
export function useTip() {
  const [tip, setTip] = useState<TipState | null>(null)
  const bind = (container: React.RefObject<HTMLElement | null>, text: string) => {
    const show = (e: React.SyntheticEvent<Element>) => {
      const c = container.current?.getBoundingClientRect()
      const r = (e.currentTarget as Element).getBoundingClientRect()
      if (c) setTip({ text, x: r.left - c.left + r.width / 2, y: r.top - c.top - 34 })
    }
    const hide = () => setTip(null)
    return { onPointerEnter: show, onFocus: show, onPointerLeave: hide, onBlur: hide, tabIndex: 0, 'aria-label': text }
  }
  const node = (
    <div className={`tip${tip ? ' show' : ''}`} style={{ left: tip?.x ?? 0, top: tip?.y ?? 0 }} aria-hidden="true">
      {tip?.text}
    </div>
  )
  return { bind, node }
}
