import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/db', () => ({
  default: { recording: { findMany: vi.fn(), findFirst: vi.fn() } },
}))

import prisma from '@/lib/db'
import { getRecording, getRecordings, getRecordingsForGig, getRecordingsForSong } from './recordings'

const row = {
  id: 'rec-1',
  title: 'Medley',
  url: 'https://example.com/medley',
  source: 'OTHER',
  kind: 'REHEARSAL',
  gigId: null,
  gig: null,
  segments: [
    { id: 'seg-1', order: 0, startSeconds: null, recordingId: 'rec-1', bandSongId: 'bs-1', bandSong: { song: { title: 'First' } } },
    { id: 'seg-2', order: 1, startSeconds: 95, recordingId: 'rec-1', bandSongId: 'bs-2', bandSong: { song: { title: 'Second' } } },
  ],
}

const newestFirst = [{ recordedOn: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }]

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(prisma.recording.findMany).mockResolvedValue([row] as never)
})

describe('recordings service', () => {
  it("lists the band's active recordings, newest first and undated last", async () => {
    await getRecordings('band-1')
    expect(prisma.recording.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { bandId: 'band-1', isActive: true }, orderBy: newestFirst })
    )
  })

  it('returns segments with the BandSong id and song title', async () => {
    const [recording] = await getRecordings('band-1')
    expect(recording.segments).toEqual([
      { id: 'seg-1', order: 0, startSeconds: null, songId: 'bs-1', title: 'First' },
      { id: 'seg-2', order: 1, startSeconds: 95, songId: 'bs-2', title: 'Second' },
    ])
  })

  it('looks a recording up by id within the band', async () => {
    vi.mocked(prisma.recording.findFirst).mockResolvedValue(row as never)
    expect((await getRecording('band-1', 'rec-1'))?.id).toBe('rec-1')
    expect(prisma.recording.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'rec-1', bandId: 'band-1', isActive: true } })
    )
  })

  it("returns null for a missing, removed or other band's recording", async () => {
    vi.mocked(prisma.recording.findFirst).mockResolvedValue(null)
    expect(await getRecording('band-2', 'rec-1')).toBeNull()
  })

  it("lists a gig's recordings by coverage, then set", async () => {
    await getRecordingsForGig('band-1', 'gig-1')
    expect(prisma.recording.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { bandId: 'band-1', gigId: 'gig-1', isActive: true },
        orderBy: [{ coverage: 'asc' }, { setNumber: 'asc' }, { createdAt: 'asc' }],
      })
    )
  })

  it('finds a song through the segments, keeping the other songs in each recording', async () => {
    const [recording] = await getRecordingsForSong('band-1', 'bs-2')
    expect(prisma.recording.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { bandId: 'band-1', isActive: true, segments: { some: { bandSongId: 'bs-2' } } },
        orderBy: newestFirst,
      })
    )
    expect(recording.segments).toHaveLength(2)
  })
})
