'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import prisma from '@/lib/db'
import { getGig, calculateTotalExpenses, calculateGigNet } from '@/lib/services/gigs'
import { getBandContext } from '@/lib/band'
import { areOwned, assertOwned, isOwned } from '@/lib/ownership'
import type { SetSection } from '@/lib/types'

export type GigActionState = { error: string } | null

export async function createGig(_state: GigActionState, formData: FormData): Promise<GigActionState> {
  const venueId = formData.get('venueId') as string
  const existingSetlistId = (formData.get('setlistId') as string) || null
  const shouldCreateSetlist = formData.get('createSetlist') === 'true'
  const dateStr = formData.get('date') as string
  const startTime = (formData.get('startTime') as string) || null
  const endTime = (formData.get('endTime') as string) || null
  const amountContractedStr = formData.get('amountContracted') as string
  const amountPaidStr = formData.get('amountPaid') as string
  const paidAtStr = formData.get('paidAt') as string
  const tipsStr = formData.get('tips') as string
  const otherRevenueStr = formData.get('otherRevenue') as string
  const isCancelled = formData.get('cancelled') === 'on'
  const cancelledAtStr = formData.get('cancelledAt') as string
  const cancellationFeeStr = formData.get('cancellationFee') as string
  const showOnPublicSite = formData.get('showOnPublicSite') === 'on'
  const notes = formData.get('notes') as string
  const setlistCreatorId = (formData.get('setlistCreatorId') as string) || null
  // Deduplicated: createMany below has no ON CONFLICT clause, so a duplicate
  // musicianId would violate @@unique([gigId, musicianId]) and fail the whole
  // gig creation.
  const musicianIds = [...new Set(formData.getAll('musicianIds').map(String))]

  if (!venueId) return { error: 'Venue is required.' }
  if (!dateStr) return { error: 'Date is required.' }

  const date = new Date(dateStr + 'T12:00:00')
  if (isNaN(date.getTime())) return { error: 'Invalid date.' }

  if (!existingSetlistId && !shouldCreateSetlist) {
    return { error: 'Please check "Create setlist" or link an existing one.' }
  }

  const { bandId } = await getBandContext()
  if (!(await isOwned('venue', bandId, venueId))) return { error: 'Venue not found.' }
  if (existingSetlistId && !(await isOwned('setlist', bandId, existingSetlistId))) {
    return { error: 'Setlist not found.' }
  }
  if (setlistCreatorId && !(await isOwned('musician', bandId, setlistCreatorId))) {
    return { error: 'Musician not found.' }
  }
  if (!(await areOwned('musician', bandId, musicianIds))) return { error: 'Musician not found.' }

  const venue = await prisma.venue.findUnique({ where: { id: venueId }, select: { name: true } })
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const yy = String(date.getFullYear()).slice(2)
  const name = venue ? `${venue.name} - ${mm}-${dd}-${yy}` : `${mm}-${dd}-${yy}`

  let setlistId: string
  if (existingSetlistId) {
    // A Setlist is strictly 1:1 with its Gig (see #41 — reverts #34's
    // reuse-by-reference model, which let SetlistItem.wasPlayed silently
    // become shared state across every gig reusing the same setlist row).
    // "Reuse" means copy: clone the source setlist's songs into a new
    // Setlist owned by this gig, same as the old copySetlist action did.
    const source = await prisma.setlist.findUnique({
      where: { id: existingSetlistId },
      include: {
        items: { where: { isActive: true }, orderBy: [{ section: 'asc' }, { setNumber: 'asc' }, { order: 'asc' }] },
      },
    })
    const setlist = await prisma.setlist.create({
      data: {
        name,
        bandId,
        items: {
          create: (source?.items ?? []).map((item) => ({
            songId: item.songId,
            bandSongId: item.bandSongId,
            section: item.section as SetSection,
            setNumber: item.setNumber,
            order: item.order,
          })),
        },
      },
    })
    setlistId = setlist.id
  } else {
    const setlist = await prisma.setlist.create({ data: { name, bandId } })
    setlistId = setlist.id
  }

  const gig = await prisma.gig.create({
    data: {
      bandId,
      date,
      startTime,
      endTime,
      venueId,
      setlistId,
      notes: notes || null,
      amountContracted: amountContractedStr ? parseFloat(amountContractedStr) : null,
      amountPaid: amountPaidStr ? parseFloat(amountPaidStr) : null,
      paidAt: paidAtStr ? new Date(paidAtStr + 'T12:00:00') : null,
      tips: tipsStr ? parseFloat(tipsStr) : null,
      otherRevenue: otherRevenueStr ? parseFloat(otherRevenueStr) : null,
      // Un-cancelling clears the date but keeps the fee, so toggling back on restores it.
      cancelledAt: isCancelled && cancelledAtStr ? new Date(cancelledAtStr + 'T12:00:00') : null,
      cancellationFee: cancellationFeeStr ? parseFloat(cancellationFeeStr) : null,
      showOnPublicSite,
      setlistCreatorId,
    },
  })

  if (musicianIds.length > 0) {
    await prisma.gigMusician.createMany({
      data: musicianIds.map((musicianId) => ({ gigId: gig.id, musicianId })),
    })
  }

  revalidatePath('/gigs')
  redirect(`/gigs/${gig.id}`)
}

export async function updateGig(_state: GigActionState, formData: FormData): Promise<GigActionState> {
  const id = formData.get('id') as string
  const venueId = formData.get('venueId') as string
  const dateStr = formData.get('date') as string
  const startTime = (formData.get('startTime') as string) || null
  const endTime = (formData.get('endTime') as string) || null
  const amountContractedStr = formData.get('amountContracted') as string
  const amountPaidStr = formData.get('amountPaid') as string
  const paidAtStr = formData.get('paidAt') as string
  const tipsStr = formData.get('tips') as string
  const otherRevenueStr = formData.get('otherRevenue') as string
  const isCancelled = formData.get('cancelled') === 'on'
  const cancelledAtStr = formData.get('cancelledAt') as string
  const cancellationFeeStr = formData.get('cancellationFee') as string
  const showOnPublicSite = formData.get('showOnPublicSite') === 'on'
  const notes = formData.get('notes') as string
  const setlistCreatorId = (formData.get('setlistCreatorId') as string) || null

  if (!id) return { error: 'Gig not found.' }
  if (!venueId) return { error: 'Venue is required.' }
  if (!dateStr) return { error: 'Date is required.' }

  const date = new Date(dateStr + 'T12:00:00')
  if (isNaN(date.getTime())) return { error: 'Invalid date.' }

  const { bandId } = await getBandContext()
  if (!(await isOwned('gig', bandId, id))) return { error: 'Gig not found.' }
  if (!(await isOwned('venue', bandId, venueId))) return { error: 'Venue not found.' }
  if (setlistCreatorId && !(await isOwned('musician', bandId, setlistCreatorId))) {
    return { error: 'Musician not found.' }
  }

  await prisma.gig.update({
    where: { id },
    data: {
      date,
      startTime,
      endTime,
      venueId,
      amountContracted: amountContractedStr ? parseFloat(amountContractedStr) : null,
      amountPaid: amountPaidStr ? parseFloat(amountPaidStr) : null,
      paidAt: paidAtStr ? new Date(paidAtStr + 'T12:00:00') : null,
      tips: tipsStr ? parseFloat(tipsStr) : null,
      otherRevenue: otherRevenueStr ? parseFloat(otherRevenueStr) : null,
      // Un-cancelling clears the date but keeps the fee, so toggling back on restores it.
      cancelledAt: isCancelled && cancelledAtStr ? new Date(cancelledAtStr + 'T12:00:00') : null,
      cancellationFee: cancellationFeeStr ? parseFloat(cancellationFeeStr) : null,
      showOnPublicSite,
      notes: notes || null,
      setlistCreatorId,
    },
  })

  revalidatePath('/gigs')
  redirect(`/gigs/${id}`)
}

export async function deleteGig(id: string): Promise<void> {
  const { bandId } = await getBandContext()
  await assertOwned('gig', bandId, id)
  // The setlist goes too: it's strictly 1:1 with its gig (#41), so leaving it
  // active would surface a dead gig in New Gig's copy-from picker (#93).
  await prisma.$transaction([
    prisma.expense.updateMany({ where: { gigId: id }, data: { isActive: false } }),
    prisma.gigMusician.updateMany({ where: { gigId: id }, data: { isActive: false } }),
    prisma.setlist.updateMany({ where: { gig: { id } }, data: { isActive: false } }),
    prisma.gig.update({ where: { id }, data: { isActive: false } }),
  ])
  revalidatePath('/gigs')
  redirect('/gigs')
}

export async function copySetlistToGig(gigId: string, sourceSetlistId: string): Promise<GigActionState> {
  const { bandId } = await getBandContext()
  const gig = await prisma.gig.findFirst({
    where: { id: gigId, bandId },
    select: { setlistId: true, isActive: true },
  })
  if (!gig || !gig.isActive) return { error: 'Gig not found.' }
  if (gig.setlistId === sourceSetlistId) return { error: 'Cannot copy a setlist onto itself.' }

  const source = await prisma.setlist.findFirst({
    where: { id: sourceSetlistId, bandId },
    select: {
      isActive: true,
      items: {
        where: { isActive: true },
        select: { songId: true, bandSongId: true, section: true, setNumber: true, order: true },
      },
    },
  })
  if (!source || !source.isActive) return { error: 'Source setlist not found.' }
  if (source.items.length === 0) return { error: 'Source setlist has no songs.' }

  // One transaction so a failed clone can't leave the gig with its old songs
  // already soft-deleted.
  await prisma.$transaction([
    prisma.setlistItem.updateMany({
      where: { setlistId: gig.setlistId, isActive: true },
      data: { isActive: false },
    }),
    prisma.setlistItem.createMany({
      data: source.items.map((item) => ({
        setlistId: gig.setlistId,
        songId: item.songId,
        bandSongId: item.bandSongId,
        section: item.section as SetSection,
        setNumber: item.setNumber,
        order: item.order,
      })),
    }),
  ])

  revalidatePath(`/gigs/${gigId}`)
  return null
}

export async function addExpense(formData: FormData): Promise<void> {
  const gigId = formData.get('gigId') as string
  const description = formData.get('description') as string
  const amount = formData.get('amount') as string

  if (!gigId || !description || !amount) return

  const { bandId } = await getBandContext()
  await assertOwned('gig', bandId, gigId)
  await prisma.expense.create({ data: { gigId, description, amount: parseFloat(amount) } })
  revalidatePath(`/gigs/${gigId}`)
}

export async function removeExpense(expenseId: string): Promise<void> {
  const { bandId } = await getBandContext()
  await assertOwned('expense', bandId, expenseId)
  const expense = await prisma.expense.update({ where: { id: expenseId }, data: { isActive: false } })
  revalidatePath(`/gigs/${expense.gigId}`)
}

export async function bulkAddMusicians(formData: FormData): Promise<void> {
  const gigId = formData.get('gigId') as string
  const musicianIds = formData.getAll('musicianIds').map(String)

  if (!gigId || musicianIds.length === 0) return

  const { bandId } = await getBandContext()
  await assertOwned('gig', bandId, gigId)
  await assertOwned('musician', bandId, ...musicianIds)

  // A musician previously removed from this gig leaves behind an inactive
  // GigMusician row, which the @@unique([gigId, musicianId]) constraint
  // still occupies — reactivate it instead of inserting a duplicate.
  await Promise.all(
    musicianIds.map((musicianId) =>
      prisma.gigMusician.upsert({
        where: { gigId_musicianId: { gigId, musicianId } },
        create: { gigId, musicianId },
        update: { isActive: true },
      })
    )
  )
  revalidatePath(`/gigs/${gigId}`)
}

export async function removeMusician(gigMusicianId: string): Promise<void> {
  const { bandId } = await getBandContext()
  await assertOwned('gigMusician', bandId, gigMusicianId)
  const musician = await prisma.gigMusician.update({ where: { id: gigMusicianId }, data: { isActive: false } })
  revalidatePath(`/gigs/${musician.gigId}`)
}

// Backs the Edit Gig form's standalone Musicians section: the checked state of
// the roster checklist directly IS the gig's musician list, submitted via its
// own action/button independent of the rest of the form's Save Changes.
export async function syncGigMusicians(formData: FormData): Promise<void> {
  const gigId = formData.get('gigId') as string
  if (!gigId) return

  const selectedIds = new Set(formData.getAll('musicianIds').map(String))

  const { bandId } = await getBandContext()
  await assertOwned('gig', bandId, gigId)
  await assertOwned('musician', bandId, ...selectedIds)

  const current = await prisma.gigMusician.findMany({
    where: { gigId, isActive: true },
    select: { id: true, musicianId: true },
  })
  const currentIds = new Set(current.map((gm) => gm.musicianId))

  const toAdd = [...selectedIds].filter((musicianId) => !currentIds.has(musicianId))
  const toRemove = current.filter((gm) => !selectedIds.has(gm.musicianId))

  await Promise.all([
    ...toAdd.map((musicianId) =>
      prisma.gigMusician.upsert({
        where: { gigId_musicianId: { gigId, musicianId } },
        create: { gigId, musicianId },
        update: { isActive: true },
      })
    ),
    ...(toRemove.length > 0
      ? [
          prisma.gigMusician.updateMany({
            where: { id: { in: toRemove.map((gm) => gm.id) } },
            data: { isActive: false },
          }),
        ]
      : []),
  ])

  revalidatePath(`/gigs/${gigId}`)
}

export async function updateMusicianPayment(formData: FormData): Promise<void> {
  const gigMusicianId = formData.get('gigMusicianId') as string
  const amountPaidStr = formData.get('amountPaid') as string
  const paidAtStr = formData.get('paidAt') as string

  if (!gigMusicianId) return

  const { bandId } = await getBandContext()
  await assertOwned('gigMusician', bandId, gigMusicianId)
  const musician = await prisma.gigMusician.update({
    where: { id: gigMusicianId },
    data: {
      amountPaid: amountPaidStr ? parseFloat(amountPaidStr) : null,
      paidAt: paidAtStr ? new Date(paidAtStr + 'T12:00:00') : null,
    },
  })
  revalidatePath(`/gigs/${musician.gigId}`)
}

export async function markAllMusiciansPaid(formData: FormData): Promise<void> {
  const gigId = formData.get('gigId') as string
  const paidAtStr = formData.get('paidAt') as string

  if (!gigId || !paidAtStr) return

  const { bandId } = await getBandContext()
  const gig = await getGig(bandId, gigId)
  if (!gig || gig.musicians.length === 0) return

  const totalExpenses = calculateTotalExpenses(gig.expenses)
  const net = calculateGigNet(gig, totalExpenses)
  const splitAmount = net / gig.musicians.length

  await prisma.gigMusician.updateMany({
    where: { gigId, isActive: true },
    data: { amountPaid: splitAmount, paidAt: new Date(paidAtStr + 'T12:00:00') },
  })
  revalidatePath(`/gigs/${gigId}`)
}
