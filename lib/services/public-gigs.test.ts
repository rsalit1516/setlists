import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/db', () => ({
  default: { band: { findFirst: vi.fn() }, gig: { findMany: vi.fn() } },
}))

import prisma from '@/lib/db'
import { getPublicGigs } from './public-gigs'

const NOW = new Date('2026-12-12T17:00:00Z')

// More than the query selects: a careless `...row` in the service would leak these.
const row = {
  id: 'gig-1',
  date: new Date('2027-01-16T12:00:00Z'),
  startTime: '19:00',
  endTime: '23:00',
  showOnPublicSite: true,
  notes: 'Load in through the kitchen',
  amountContracted: 800,
  tips: 60,
  setlistId: 'sl-1',
  venue: {
    id: 'v-1',
    name: 'Boca Tiki Bar',
    address: '2901 N Federal Hwy',
    city: 'Boca Raton',
    state: 'FL',
    postalCode: '33431',
    notes: 'Ask for the manager',
  },
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(prisma.band.findFirst).mockResolvedValue({ id: 'band-1', timezone: 'America/New_York' } as never)
  vi.mocked(prisma.gig.findMany).mockResolvedValue([row] as never)
})

const query = () => vi.mocked(prisma.gig.findMany).mock.calls[0][0]!

describe('getPublicGigs', () => {
  it('returns exactly the public fields, whatever else the row holds', async () => {
    expect(await getPublicGigs('ruminators', NOW)).toEqual([
      {
        date: '2027-01-16',
        startTime: '19:00',
        endTime: '23:00',
        venue: {
          name: 'Boca Tiki Bar',
          streetAddress: '2901 N Federal Hwy',
          city: 'Boca Raton',
          state: 'FL',
          postalCode: '33431',
        },
      },
    ])
  })

  it('does not even read private fields from the database', async () => {
    await getPublicGigs('ruminators', NOW)
    expect(query().select).toEqual({
      date: true,
      startTime: true,
      endTime: true,
      showOnPublicSite: true,
      venue: { select: { name: true, address: true, city: true, state: true, postalCode: true } },
    })
  })

  it('lists a private gig by date and time only, with "Private gig" for the venue', async () => {
    vi.mocked(prisma.gig.findMany).mockResolvedValue([{ ...row, showOnPublicSite: false }] as never)
    const gigs = await getPublicGigs('ruminators', NOW)
    expect(gigs).toEqual([
      {
        date: '2027-01-16',
        startTime: '19:00',
        endTime: '23:00',
        venue: { name: 'Private gig', streetAddress: null, city: null, state: null, postalCode: null },
      },
    ])
    const text = JSON.stringify(gigs)
    for (const secret of ['Boca Tiki Bar', '2901 N Federal Hwy', 'Boca Raton', '33431']) {
      expect(text).not.toContain(secret)
    }
  })

  it("asks for the band's upcoming, active, uncancelled gigs, public or private, in date order", async () => {
    await getPublicGigs('ruminators', NOW)
    expect(query().where).toEqual({
      bandId: 'band-1',
      isActive: true,
      cancelledAt: null,
      date: { gte: new Date('2026-12-12T00:00:00Z') },
    })
    expect(query().orderBy).toEqual([{ date: 'asc' }, { startTime: 'asc' }])
  })

  it("keeps tonight's gig until midnight in the band's timezone, not UTC", async () => {
    await getPublicGigs('ruminators', new Date('2026-12-13T04:59:00Z')) // 11:59 PM on the 12th in New York
    expect(query().where?.date).toEqual({ gte: new Date('2026-12-12T00:00:00Z') })

    vi.mocked(prisma.gig.findMany).mockClear()
    await getPublicGigs('ruminators', new Date('2026-12-13T05:00:00Z'))
    expect(query().where?.date).toEqual({ gte: new Date('2026-12-13T00:00:00Z') })
  })

  it('returns an empty list for a band with nothing coming up', async () => {
    vi.mocked(prisma.gig.findMany).mockResolvedValue([])
    expect(await getPublicGigs('ruminators', NOW)).toEqual([])
  })

  it('returns null without reading gigs when no active band has the slug', async () => {
    vi.mocked(prisma.band.findFirst).mockResolvedValue(null)
    expect(await getPublicGigs('nobody', NOW)).toBeNull()
    expect(vi.mocked(prisma.band.findFirst).mock.calls[0][0]?.where).toEqual({ publicSlug: 'nobody', isActive: true })
    expect(prisma.gig.findMany).not.toHaveBeenCalled()
  })
})
