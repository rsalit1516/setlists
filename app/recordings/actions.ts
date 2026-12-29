'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import prisma from '@/lib/db'
import { getBandContext } from '@/lib/band'
import { areOwned, assertOwned, isOwned } from '@/lib/ownership'
import { parseRecordingLink } from '@/lib/recording-links'
import type { RecordingCoverage, RecordingKind } from '@/lib/types'

export type RecordingActionState = { error: string } | null

const KINDS: readonly string[] = ['REHEARSAL', 'SHOW', 'STUDIO'] satisfies RecordingKind[]
const COVERAGES: readonly string[] = ['FULL', 'SET', 'SONGS'] satisfies RecordingCoverage[]
const DUPLICATE = { error: 'That file is already in your recordings.' }

function parseRecordingForm(formData: FormData) {
  const text = (field: string) => ((formData.get(field) as string | null) ?? '').trim()

  const link = parseRecordingLink(text('url'))
  if ('error' in link) return link
  const title = text('title')
  if (!title) return { error: 'Title is required.' }
  const kind = text('kind')
  if (!KINDS.includes(kind)) return { error: 'Choose rehearsal, show or studio.' }
  const coverage = text('coverage')
  if (!COVERAGES.includes(coverage)) return { error: 'Choose what the recording covers.' }

  const setNumber = coverage === 'SET' ? Number(text('setNumber')) : null
  if (setNumber !== null && !(Number.isInteger(setNumber) && setNumber >= 1 && setNumber <= 20)) {
    return { error: 'Enter which set this is.' }
  }

  const dateStr = text('recordedOn')
  const recordedOn = dateStr ? new Date(`${dateStr}T00:00:00Z`) : null
  if (recordedOn && isNaN(recordedOn.getTime())) return { error: 'Invalid date.' }

  // The form sends one segmentId (blank for a new song) alongside each songId, in playing order.
  const segmentIds = formData.getAll('segmentIds').map(String)
  const songs = formData.getAll('songIds').map((id, i) => ({ bandSongId: String(id), segmentId: segmentIds[i] || null }))

  return {
    data: {
      ...link,
      title,
      kind: kind as RecordingKind,
      coverage: coverage as RecordingCoverage,
      setNumber,
      recordedOn,
      // Only a show happens at a gig.
      gigId: (kind === 'SHOW' && text('gigId')) || null,
      notes: text('notes') || null,
      showOnPublicSite: formData.get('showOnPublicSite') === 'on',
    },
    songs,
  }
}

// A recording also shows on the pages of its gig and songs, and an edit can move it between them.
function revalidateRecordings() {
  revalidatePath('/recordings')
  revalidatePath('/gigs/[id]', 'page')
  revalidatePath('/songs/[id]', 'page')
}

async function findUnowned(bandId: string, gigId: string | null, songIds: string[]): Promise<RecordingActionState> {
  if (gigId && !(await isOwned('gig', bandId, gigId))) return { error: 'Gig not found.' }
  if (!(await areOwned('bandSong', bandId, songIds))) return { error: 'Song not found.' }
  return null
}

function toFailure(e: unknown, fallback: string): { error: string } {
  const isDuplicate = typeof e === 'object' && e !== null && 'code' in e && e.code === 'P2002'
  return isDuplicate ? DUPLICATE : { error: fallback }
}

export async function createRecording(_state: RecordingActionState, formData: FormData): Promise<RecordingActionState> {
  const parsed = parseRecordingForm(formData)
  if ('error' in parsed) return parsed
  const { data, songs } = parsed

  const { bandId } = await getBandContext()
  const unowned = await findUnowned(bandId, data.gigId, songs.map((s) => s.bandSongId))
  if (unowned) return unowned

  try {
    await prisma.recording.create({
      data: {
        ...data,
        bandId,
        segments: { create: songs.map(({ bandSongId }, order) => ({ bandSongId, order })) },
      },
    })
  } catch (e) {
    return toFailure(e, 'Failed to add recording.')
  }

  revalidateRecordings()
  redirect(formData.get('returnToGig') && data.gigId ? `/gigs/${data.gigId}` : '/recordings')
}

export async function updateRecording(_state: RecordingActionState, formData: FormData): Promise<RecordingActionState> {
  const id = formData.get('id') as string
  const parsed = parseRecordingForm(formData)
  if ('error' in parsed) return parsed
  const { data, songs } = parsed

  const { bandId } = await getBandContext()
  if (!id || !(await isOwned('recording', bandId, id))) return { error: 'Recording not found.' }
  const unowned = await findUnowned(bandId, data.gigId, songs.map((s) => s.bandSongId))
  if (unowned) return unowned

  // Songs that stay keep their row, and with it their start time. Segment ids come from the browser,
  // so only ones that really belong to this recording and song count.
  const existing = await prisma.recordingSegment.findMany({ where: { recordingId: id } })
  const kept = new Map(existing.map((s) => [s.id, s.bandSongId]))
  const update: { where: { id: string }; data: { order: number } }[] = []
  const create: { bandSongId: string; order: number }[] = []
  songs.forEach(({ bandSongId, segmentId }, order) => {
    if (segmentId && kept.get(segmentId) === bandSongId) {
      kept.delete(segmentId)
      update.push({ where: { id: segmentId }, data: { order } })
    } else {
      create.push({ bandSongId, order })
    }
  })

  try {
    await prisma.recording.update({
      where: { id },
      data: { ...data, segments: { deleteMany: { id: { in: [...kept.keys()] } }, update, create } },
    })
  } catch (e) {
    return toFailure(e, 'Failed to update recording.')
  }

  revalidateRecordings()
  redirect('/recordings')
}

// Removes the link only; the file in Drive or YouTube is untouched. Clearing externalId lets the same
// file be added again later.
export async function deleteRecording(id: string): Promise<void> {
  const { bandId } = await getBandContext()
  await assertOwned('recording', bandId, id)
  await prisma.recording.update({ where: { id }, data: { isActive: false, externalId: null } })
  revalidateRecordings()
}
