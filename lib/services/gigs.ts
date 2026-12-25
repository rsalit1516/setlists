import prisma from '@/lib/db'
import type { GigSummary, GigWithDetails, GigPerformanceData, GigMusician, GigMonthGroup } from '@/lib/types'
import { sanitizeLyricsHtml } from '@/lib/services/sanitize-lyrics'

function toStr(d: unknown): string | null {
  if (d === null || d === undefined) return null
  return String(d)
}

export function calculateTotalExpenses(expenses: { amount: string }[]): number {
  return expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0)
}

// Net = everything the band actually received for the gig, minus what it spent.
// Musician payouts aren't subtracted here — they're paid out of this net, not on top of it.
export function calculateGigNet(
  gig: { amountPaid: string | null; tips: string | null; otherRevenue: string | null },
  totalExpenses: number
): number {
  const paid = gig.amountPaid ? parseFloat(gig.amountPaid) : 0
  const tips = gig.tips ? parseFloat(gig.tips) : 0
  const other = gig.otherRevenue ? parseFloat(gig.otherRevenue) : 0
  return paid + tips + other - totalExpenses
}

export type MusicianPayoutStatus = 'all' | 'some' | 'none'

// Derived, never stored — per #19, a gig's musician-payout status always comes
// from each GigMusician's paidAt, not a separate gig-level column.
export function deriveMusicianPayoutStatus(
  musicians: Pick<GigMusician, 'paidAt'>[]
): MusicianPayoutStatus | null {
  if (musicians.length === 0) return null
  const paidCount = musicians.filter((m) => m.paidAt !== null).length
  if (paidCount === 0) return 'none'
  if (paidCount === musicians.length) return 'all'
  return 'some'
}

export async function getGigs(bandId: string): Promise<GigSummary[]> {
  const rows = await prisma.gig.findMany({
    where: { bandId, isActive: true },
    orderBy: { date: 'desc' },
    include: {
      venue: { select: { name: true } },
      setlist: { select: { name: true } },
      setlistCreator: { select: { name: true } },
      _count: { select: { musicians: { where: { isActive: true } } } },
    },
  })
  return rows.map((r) => ({
    ...r,
    amountContracted: toStr(r.amountContracted),
    amountPaid: toStr(r.amountPaid),
    tips: toStr(r.tips),
    otherRevenue: toStr(r.otherRevenue),
    cancellationFee: toStr(r.cancellationFee),
  }))
}

// Cheap existence check — lets the Month calendar view show the same "No gigs
// yet." empty state as Compact/Quarter without fetching the full gig history
// just to find out the app has zero gigs (as opposed to zero gigs *this month*).
export async function hasAnyGigs(bandId: string): Promise<boolean> {
  const count = await prisma.gig.count({ where: { bandId, isActive: true } })
  return count > 0
}

// Half-open range [start, end) — used by the Month calendar view so it only
// queries the visible month instead of the full gig history.
export async function getGigsInRange(bandId: string, start: Date, end: Date): Promise<GigSummary[]> {
  const rows = await prisma.gig.findMany({
    where: { bandId, isActive: true, date: { gte: start, lt: end } },
    orderBy: { date: 'asc' },
    include: {
      venue: { select: { name: true } },
      setlist: { select: { name: true } },
      setlistCreator: { select: { name: true } },
      _count: { select: { musicians: { where: { isActive: true } } } },
    },
  })
  return rows.map((r) => ({
    ...r,
    amountContracted: toStr(r.amountContracted),
    amountPaid: toStr(r.amountPaid),
    tips: toStr(r.tips),
    otherRevenue: toStr(r.otherRevenue),
    cancellationFee: toStr(r.cancellationFee),
  }))
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// Buckets already-ordered gigs into month groups, preserving order within and across
// months. `today` defaults to the real current date; tests pass a fixed one.
export function groupGigsByMonth(gigs: GigSummary[], today: Date = new Date()): GigMonthGroup[] {
  const currentKey = monthKey(today)
  const nextMonthDate = new Date(today.getFullYear(), today.getMonth() + 1, 1)
  const nextKey = monthKey(nextMonthDate)
  const nextMonthExpandedByDefault = today.getDate() > 15

  const groups = new Map<string, GigMonthGroup>()
  for (const gig of gigs) {
    const key = monthKey(gig.date)
    let group = groups.get(key)
    if (!group) {
      const defaultExpanded =
        key === currentKey || (key === nextKey && nextMonthExpandedByDefault)
      group = {
        key,
        label: gig.date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        gigs: [],
        defaultExpanded,
      }
      groups.set(key, group)
    }
    group.gigs.push(gig)
  }
  return Array.from(groups.values())
}

export async function getGigForPerformance(bandId: string, id: string): Promise<GigPerformanceData | null> {
  return prisma.gig.findFirst({
    where: { id, bandId, isActive: true },
    select: {
      id: true,
      date: true,
      venue: { select: { name: true } },
      setlist: {
        select: {
          items: {
            where: { isActive: true },
            select: {
              id: true,
              order: true,
              section: true,
              setNumber: true,
              bandSong: {
                select: {
                  performanceNotes: true,
                  song: {
                    select: { title: true, key: true, bpm: true, lyrics: true, lyricsSource: true, chartFileUrl: true, chartFileType: true },
                  },
                },
              },
            },
            orderBy: [{ setNumber: 'asc' }, { order: 'asc' }],
          },
        },
      },
    },
  }).then((row) => {
    if (!row) return null
    const items = row.setlist.items.map(({ bandSong, ...i }) => ({
      ...i,
      song: {
        ...bandSong.song,
        lyrics: sanitizeLyricsHtml(bandSong.song.lyrics),
        performanceNotes: bandSong.performanceNotes,
      },
    }))
    const soundcheck = items.filter((i) => i.section === 'SOUNDCHECK')
    const main = items.filter((i) => i.section === 'MAIN')
    const encore = items.filter((i) => i.section === 'ENCORE')
    return { id: row.id, date: row.date, venue: row.venue, items: [...soundcheck, ...main, ...encore] }
  })
}

export async function getGig(bandId: string, id: string): Promise<GigWithDetails | null> {
  const row = await prisma.gig.findFirst({
    where: { id, bandId, isActive: true },
    include: {
      venue: true,
      setlistCreator: true,
      setlist: {
          include: {
            items: {
              where: { isActive: true },
              include: { bandSong: { select: { singer: true, performanceNotes: true, song: { select: { title: true, key: true } } } } },
              orderBy: [{ setNumber: 'asc' }, { order: 'asc' }],
            },
          },
        },
      expenses: { where: { isActive: true }, orderBy: { createdAt: 'asc' } },
      musicians: {
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
        include: { musician: true },
      },
    },
  })
  if (!row) return null
  return {
    ...row,
    setlist: {
      ...row.setlist,
      items: row.setlist.items.map(({ bandSong, ...item }) => ({
        ...item,
        song: {
          title: bandSong.song.title,
          key: bandSong.song.key,
          singer: bandSong.singer,
          performanceNotes: bandSong.performanceNotes,
        },
      })),
    },
    amountContracted: toStr(row.amountContracted),
    amountPaid: toStr(row.amountPaid),
    tips: toStr(row.tips),
    otherRevenue: toStr(row.otherRevenue),
    cancellationFee: toStr(row.cancellationFee),
    expenses: row.expenses.map((e) => ({ ...e, amount: toStr(e.amount)! })),
    musicians: row.musicians.map((m) => ({ ...m, amountPaid: toStr(m.amountPaid) })),
  }
}
