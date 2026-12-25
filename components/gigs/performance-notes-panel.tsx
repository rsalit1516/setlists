import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { cn } from '@/lib/utils'

// Keyboard clicks report detail 0. After a tap or mouse click, focus is handed back so arrow keys and
// Space (including foot pedals that send them) keep changing songs.
function releasePointerFocus(e: MouseEvent) {
  if (e.detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

function NotesText({ notes }: { notes: string }) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const [moreBelow, setMoreBelow] = useState(false)

  function measure() {
    const el = scrollRef.current
    // 1px of slack: scrollTop is fractional on zoomed and high-density screens.
    if (el) setMoreBelow(el.scrollHeight - el.clientHeight - el.scrollTop > 1)
  }

  // Also reports once on observe, and again on rotation or when a late font changes the text's height.
  useEffect(() => {
    const observer = new ResizeObserver(measure)
    if (scrollRef.current) observer.observe(scrollRef.current)
    if (textRef.current) observer.observe(textRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="relative flex min-h-0 flex-col">
      <div
        ref={scrollRef}
        onScroll={measure}
        role="group"
        aria-label="Notes text"
        tabIndex={0}
        className={cn(
          'min-h-0 overflow-y-auto overscroll-contain px-6 text-lg leading-snug wrap-break-word whitespace-pre-wrap sm:text-xl',
          moreBelow && 'mask-b-from-[calc(100%-2rem)]'
        )}
      >
        <div ref={textRef} className="pb-3">
          {notes}
        </div>
      </div>
      {/* The fade alone doesn't show when the cut falls on a blank line. */}
      {moreBelow && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-6 bottom-1 rounded-full bg-amber-300 px-2 py-0.5 text-xs font-semibold text-black"
        >
          More ↓
        </span>
      )}
    </div>
  )
}

export function PerformanceNotesPanel({
  notes,
  open,
  onToggle,
}: {
  notes: string
  open: boolean
  onToggle: () => void
}) {
  return (
    <section
      aria-label="Performance notes"
      data-no-nav
      onClick={releasePointerFocus}
      className="flex max-h-2/5 shrink-0 flex-col border-b border-amber-300/30 bg-amber-300/10"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-11 w-full shrink-0 items-center justify-between px-6 text-sm font-semibold text-amber-300"
      >
        Notes
        <span aria-hidden="true">{open ? '▲' : '▼'}</span>
      </button>
      {open && <NotesText notes={notes} />}
    </section>
  )
}
