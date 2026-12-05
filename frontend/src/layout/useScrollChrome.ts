import { useEffect, useRef } from 'react'

/** Reading-progress bar and a header border that appears once you scroll. */
export function useScrollChrome() {
  const bar = useRef<HTMLDivElement>(null)
  const header = useRef<HTMLElement>(null)
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      if (bar.current) bar.current.style.transform = `scaleX(${max > 40 ? scrollY / max : 0})`
      header.current?.classList.toggle('scrolled', scrollY > 8)
    }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    onScroll()
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
    }
  }, [])
  return { bar, header }
}
