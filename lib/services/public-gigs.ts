import prisma from '@/lib/db'
import type { PublicGig } from '@/lib/types'

// YYYY-MM-DD in the given timezone; en-CA is the locale that formats dates that way.
function calendarDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

const PRIVATE_VENUE: PublicGig['venue'] = {
  name: 'Private gig',
  streetAddress: null,
  city: null,
  state: null,
  postalCode: null,
}

// The one read that isn't scoped by getBandContext(): callers are anonymous, so the band comes from
// its public slug. Returns null when no band has that slug. Selects and maps field by field so a new
// Gig or Venue column never becomes public by accident.
export async function getPublicGigs(slug: string, now: Date = new Date()): Promise<PublicGig[] | null> {
  const band = await prisma.band.findFirst({
    where: { publicSlug: slug, isActive: true },
    select: { id: true, timezone: true },
  })
  if (!band) return null

  const rows = await prisma.gig.findMany({
    where: {
      bandId: band.id,
      isActive: true,
      cancelledAt: null,
      // Gig.date is a calendar day stored at noon (ADR 0001), so midnight UTC is before it on any server.
      date: { gte: new Date(`${calendarDate(now, band.timezone)}T00:00:00Z`) },
    },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    select: {
      date: true,
      startTime: true,
      endTime: true,
      showOnPublicSite: true,
      venue: { select: { name: true, address: true, city: true, state: true, postalCode: true } },
    },
  })

  return rows.map(({ date, startTime, endTime, showOnPublicSite, venue }) => ({
    date: date.toISOString().slice(0, 10),
    startTime,
    endTime,
    // A private party's venue may be someone's home: publish that the band is booked, never where.
    venue: showOnPublicSite
      ? {
          name: venue.name,
          streetAddress: venue.address,
          city: venue.city,
          state: venue.state,
          postalCode: venue.postalCode,
        }
      : PRIVATE_VENUE,
  }))
}
