'use client'

import { DropdownMenuItem } from '@/components/ui/dropdown-menu'

function printSetlist(withNotes: boolean) {
  const root = document.documentElement
  root.toggleAttribute('data-print-notes', withNotes)
  if (withNotes) {
    window.addEventListener('afterprint', () => root.removeAttribute('data-print-notes'), { once: true })
  }
  window.print()
}

export function PrintMenuItem({ withNotes = false }: { withNotes?: boolean }) {
  return (
    <DropdownMenuItem className="min-h-11" onClick={() => printSetlist(withNotes)}>
      {withNotes ? 'Print Setlist with Notes' : 'Print Setlist'}
    </DropdownMenuItem>
  )
}
