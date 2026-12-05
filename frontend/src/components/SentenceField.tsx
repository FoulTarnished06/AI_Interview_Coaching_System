import { useEffect, useId, useRef, useState } from 'react'

export interface FieldOption {
  value: string
  label: string
  disabled?: boolean
  hint?: string
}

const Chevron = () => (
  <svg className="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
)
const Check = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7" /></svg>
)

/** Closes the popover when clicking anywhere outside `ref`. */
function useOutside(ref: React.RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close()
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [ref, open, close])
}

/** A word-sized dropdown that sits inside a sentence, with a styled list and full keyboard support. */
export function SentenceSelect({ label, value, options, onChange }: {
  label: string
  value: string
  options: FieldOption[]
  onChange: (v: string) => void
}) {
  const id = useId()
  const wrap = useRef<HTMLSpanElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const selected = options.find((o) => o.value === value) ?? options[0]
  const close = () => setOpen(false)
  useOutside(wrap, open, close)

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const step = (from: number, dir: 1 | -1) => {
    let i = from
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length
      if (!options[i].disabled) return i
    }
    return from
  }

  const openList = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const choose = (i: number) => {
    if (options[i]?.disabled) return
    onChange(options[i].value)
    setOpen(false)
    button.current?.focus()
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        openList()
      }
      return
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => step(a, 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => step(a, -1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(step(-1, 1)) }
    else if (e.key === 'End') { e.preventDefault(); setActive(step(options.length, -1)) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false) }
    else if (e.key === 'Tab') setOpen(false)
    else if (e.key.length === 1) {
      const i = options.findIndex((o, n) => n > active && !o.disabled && o.label.toLowerCase().startsWith(e.key.toLowerCase()))
      const j = i === -1 ? options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(e.key.toLowerCase())) : i
      if (j !== -1) setActive(j)
    }
  }

  return (
    <span className="field" ref={wrap}>
      <button ref={button} type="button" className={`blank${open ? ' open' : ''}`} aria-label={`${label}: ${selected?.label}`}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())} onKeyDown={onKey}>
        {selected?.label}
        <Chevron />
      </button>
      {open && (
        <ul className="popover" role="listbox" id={`${id}-list`} aria-label={label} ref={list}>
          {options.map((o, i) => (
            <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={o.value === value} aria-disabled={o.disabled || undefined}
              data-active={i === active} onMouseEnter={() => !o.disabled && setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(i)}>
              <span className="opt-label">{o.label}{o.hint && <span className="opt-hint">{o.hint}</span>}</span>
              {o.value === value && <Check />}
            </li>
          ))}
        </ul>
      )}
    </span>
  )
}

/** A free-text blank with styled suggestions, for the company name. */
export function SentenceCombo({ label, value, suggestions, placeholder, onChange }: {
  label: string
  value: string
  suggestions: string[]
  placeholder: string
  onChange: (v: string) => void
}) {
  const id = useId()
  const wrap = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const close = () => setOpen(false)
  useOutside(wrap, open, close)
  const matches = suggestions.filter((s) => s.toLowerCase().includes(value.trim().toLowerCase()) && s !== value).slice(0, 8)
  const show = open && matches.length > 0

  const pick = (s: string) => {
    onChange(s)
    setOpen(false)
    setActive(-1)
  }

  return (
    <span className="field" ref={wrap}>
      <input className="blank text" role="combobox" aria-label={label} aria-expanded={show} aria-controls={`${id}-list`}
        aria-autocomplete="list" aria-activedescendant={show && active >= 0 ? `${id}-${active}` : undefined}
        placeholder={placeholder} maxLength={100} value={value} size={Math.max(placeholder.length, value.length, 6)}
        onFocus={() => setOpen(true)}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(matches.length - 1, a + 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)) }
          else if (e.key === 'Enter' && show && active >= 0) { e.preventDefault(); pick(matches[active]) }
          else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false)
        }} />
      {show && (
        <ul className="popover" role="listbox" id={`${id}-list`} aria-label={`${label} suggestions`}>
          {matches.map((s, i) => (
            <li key={s} id={`${id}-${i}`} role="option" aria-selected={i === active} data-active={i === active}
              onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(s)}>
              <span className="opt-label">{s}</span>
            </li>
          ))}
        </ul>
      )}
    </span>
  )
}
