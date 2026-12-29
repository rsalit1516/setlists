import prisma from '@/lib/db'
import type { Recording } from '@/lib/types'

const include = {
  gig: { select: { id: true, date: true, venue: { select: { name: true } } } },
  segments: {
    orderBy: { order: 'asc' },
    include: { bandSong: { select: { song: { select: { title: true } } } } },
  },
} as const

const omit = { bandId: true } as const

const newestFirst = [{ recordedOn: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }] as const

type RecordingRow = Omit<Recording, 'segments'> & {
  segments: {
    id: string
    order: number
    startSeconds: number | null
    bandSongId: string
    bandSong: { song: { title: string } }
  }[]
}

function toRecording({ segments, ...recording }: RecordingRow): Recording {
  return {
    ...recording,
    segments: segments.map(({ id, order, startSeconds, bandSongId, bandSong }) => ({
      id,
      order,
      startSeconds,
      songId: bandSongId,
      title: bandSong.song.title,
    })),
  }
}

export async function getRecordings(bandId: string): Promise<Recording[]> {
  const rows = await prisma.recording.findMany({
    where: { bandId, isActive: true },
    include,
    omit,
    orderBy: [...newestFirst],
  })
  return rows.map(toRecording)
}

export async function getRecording(bandId: string, id: string): Promise<Recording | null> {
  const row = await prisma.recording.findFirst({ where: { id, bandId, isActive: true }, include, omit })
  return row && toRecording(row)
}

// Full recordings first, then each set in order, then individual songs.
export async function getRecordingsForGig(bandId: string, gigId: string): Promise<Recording[]> {
  const rows = await prisma.recording.findMany({
    where: { bandId, gigId, isActive: true },
    include,
    omit,
    orderBy: [{ coverage: 'asc' }, { setNumber: 'asc' }, { createdAt: 'asc' }],
  })
  return rows.map(toRecording)
}

// Every recording that contains the song, including longer ones where it is only one segment.
export async function getRecordingsForSong(bandId: string, bandSongId: string): Promise<Recording[]> {
  const rows = await prisma.recording.findMany({
    where: { bandId, isActive: true, segments: { some: { bandSongId } } },
    include,
    omit,
    orderBy: [...newestFirst],
  })
  return rows.map(toRecording)
}
