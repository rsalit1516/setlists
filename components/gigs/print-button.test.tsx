import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { PrintMenuItem } from './print-button'

const notesOn = () => document.documentElement.hasAttribute('data-print-notes')
let printedWithNotes: boolean[]

beforeEach(() => {
  printedWithNotes = []
  vi.stubGlobal('print', () => printedWithNotes.push(notesOn()))
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.removeAttribute('data-print-notes')
})

async function choose(name: string) {
  await userEvent.click(screen.getByText('Export'))
  await userEvent.click(await screen.findByRole('menuitem', { name }))
}

function renderMenu() {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>Export</DropdownMenuTrigger>
      <DropdownMenuContent>
        <PrintMenuItem />
        <PrintMenuItem withNotes />
      </DropdownMenuContent>
    </DropdownMenu>,
  )
}

describe('PrintMenuItem', () => {
  it('prints with notes, then goes back to printing without them', async () => {
    renderMenu()
    await choose('Print Setlist with Notes')
    expect(printedWithNotes).toEqual([true])
    window.dispatchEvent(new Event('afterprint'))
    expect(notesOn()).toBe(false)
  })

  it('prints without notes even if the browser never reported the last print as finished', async () => {
    renderMenu()
    await choose('Print Setlist with Notes')
    await choose('Print Setlist')
    expect(printedWithNotes).toEqual([true, false])
  })
})
