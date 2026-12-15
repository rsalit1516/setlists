import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mocked at the database, not the service, so this checks what actually goes out over HTTP.
vi.mock('@/lib/db', () => ({
  default: { band: { findFirst: vi.fn() }, gig: { findMany: vi.fn() } },
}))

import prisma from '@/lib/db'
import { GET } from './route'

const get = (slug: string) =>
  GET(new Request(`http://localhost/api/public/bands/${slug}/gigs`), { params: Promise.resolve({ slug }) })

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(prisma.band.findFirst).mockResolvedValue({ id: 'band-1', timezone: 'America/New_York' } as never)
  vi.mocked(prisma.gig.findMany).mockResolvedValue([
    {
      id: 'gig-1',
      date: new Date('2027-01-16T12:00:00Z'),
      startTime: '19:00',
      endTime: null,
      showOnPublicSite: true,
      notes: 'secret',
      amountContracted: 800,
      musicians: [{ id: 'm-1' }],
      expenses: [{ id: 'e-1' }],
      setlist: { name: 'secret' },
      venue: { name: 'The Walk', address: null, city: 'Coral Springs', state: 'FL', postalCode: null, notes: 'secret' },
    },
  ] as never)
})

describe('GET /api/public/bands/[slug]/gigs', () => {
  it('sends only the allow-listed fields', async () => {
    const response = await get('ruminators')
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      gigs: [
        {
          date: '2027-01-16',
          startTime: '19:00',
          endTime: null,
          venue: { name: 'The Walk', streetAddress: null, city: 'Coral Springs', state: 'FL', postalCode: null },
        },
      ],
    })
  })

  it('lets shared caches keep it for a few minutes', async () => {
    expect((await get('ruminators')).headers.get('Cache-Control')).toBe('public, s-maxage=300, stale-while-revalidate=300')
  })

  it('answers 404 for an unknown slug, uncached so a new slug works at once', async () => {
    vi.mocked(prisma.band.findFirst).mockResolvedValue(null)
    const response = await get('nobody')
    expect(response.status).toBe(404)
    expect(response.headers.get('Cache-Control')).toBeNull()
  })
})
