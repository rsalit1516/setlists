import type { MouseEvent } from 'react'

// Keyboard clicks report detail 0. After a tap or mouse click, focus is handed back so arrow keys and
// Space (including foot pedals that send them) keep changing songs.
function releasePointerFocus(e: MouseEvent) {
  if (e.detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur()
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
      {open && (
        <div
          role="group"
          aria-label="Notes text"
          tabIndex={0}
          className="min-h-0 overflow-y-auto overscroll-contain px-6 pb-3 text-lg leading-snug wrap-break-word whitespace-pre-wrap sm:text-xl"
        >
          {notes}
        </div>
      )}
    </section>
  )
}
