import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { GigSetlistPdf } from './gig-setlist-pdf'
import type { PrintLayout } from '@/lib/setlist-print'

const emptyLayout: PrintLayout = { soundcheck: [], encore: [], columns: [] }

// Regression guard for https://github.com/rsalit1516/setlists/issues/4 —
// the "Download PDF" path must stay landscape independent of the browser's
// print-preview @page handling, which some browsers/drivers ignore.
describe('GigSetlistPdf', () => {
  it('renders the PDF page in landscape orientation', () => {
    const document = GigSetlistPdf({
      venueName: 'The Jazz Club',
      date: 'Friday, May 15, 2026',
      layout: emptyLayout,
    })
    const page = document.props.children
    expect(page.props.orientation).toBe('landscape')
  })

  describe('performance notes', () => {
    const song = (title: string, notes: string | null) => ({ title, key: 'G', notes, displayNumber: 1 })
    const layout: PrintLayout = {
      soundcheck: [song('Check', 'check notes')],
      columns: [{ label: 'Set 1', songs: [song('Opener', 'B♭ solo')] }],
      encore: [song('Closer', 'encore notes')],
    }
    const markup = (showNotes?: boolean) =>
      renderToStaticMarkup(GigSetlistPdf({ venueName: 'V', date: 'D', layout, showNotes }))

    it('are left out unless asked for', () => {
      expect(markup()).toContain('Opener')
      expect(markup()).not.toMatch(/notes|solo/)
    })

    it('appear for soundcheck, set and encore songs', () => {
      const html = markup(true)
      for (const notes of ['check notes', 'Bb solo', 'encore notes']) expect(html).toContain(notes)
    })
  })
})
