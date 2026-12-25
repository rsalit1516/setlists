// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/band', () => ({ getBandContext: vi.fn().mockResolvedValue({ bandId: 'band-1' }) }))
vi.mock('@/lib/services/gigs', () => ({ getGig: vi.fn() }))
vi.mock('@/lib/pdf/gig-setlist-pdf', () => ({ GigSetlistPdf: vi.fn() }))
vi.mock('@react-pdf/renderer', () => ({ renderToBuffer: vi.fn().mockResolvedValue(Buffer.from('pdf')) }))

import { getGig } from '@/lib/services/gigs'
import { GigSetlistPdf } from '@/lib/pdf/gig-setlist-pdf'
import { GET } from './route'

const get = (query = '') =>
  GET(new Request(`http://localhost/gigs/gig-1/pdf${query}`), { params: Promise.resolve({ id: 'gig-1' }) })

beforeEach(() => {
  vi.mocked(GigSetlistPdf).mockClear()
  vi.mocked(getGig).mockResolvedValue({
    venue: { name: 'The Jazz Club' },
    date: new Date('2026-05-15T12:00:00Z'),
    setlist: { items: [] },
  } as never)
})

describe('GET /gigs/[id]/pdf', () => {
  it('leaves notes out by default', async () => {
    const response = await get()
    expect(GigSetlistPdf).toHaveBeenCalledWith(expect.objectContaining({ showNotes: false }))
    expect(response.headers.get('Content-Disposition')).toContain('"The-Jazz-Club-2026-05-15-setlist.pdf"')
  })

  it('includes notes, and says so in the file name, with ?notes=1', async () => {
    const response = await get('?notes=1')
    expect(GigSetlistPdf).toHaveBeenCalledWith(expect.objectContaining({ showNotes: true }))
    expect(response.headers.get('Content-Disposition')).toContain('"The-Jazz-Club-2026-05-15-setlist-with-notes.pdf"')
  })

  it("returns 404 for a gig the band doesn't have", async () => {
    vi.mocked(getGig).mockResolvedValue(null)
    expect((await get('?notes=1')).status).toBe(404)
    expect(getGig).toHaveBeenCalledWith('band-1', 'gig-1')
  })
})
