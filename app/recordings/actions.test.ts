import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/db', () => ({
  default: {
    recording: { create: vi.fn(), update: vi.fn() },
    recordingSegment: { findMany: vi.fn() },
  },
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
}))
vi.mock('@/lib/ownership', async () => ({
  ...(await vi.importActual<typeof import('@/lib/ownership')>('@/lib/ownership')),
  isOwned: vi.fn(),
  areOwned: vi.fn(),
  assertOwned: vi.fn(),
}))

import { revalidatePath } from 'next/cache'
import prisma from '@/lib/db'
import { DEFAULT_BAND_ID } from '@/lib/band'
import { areOwned, assertOwned, isOwned, NotFoundError } from '@/lib/ownership'
import { createRecording, deleteRecording, updateRecording } from './actions'

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(isOwned).mockResolvedValue(true)
  vi.mocked(areOwned).mockResolvedValue(true)
  vi.mocked(prisma.recordingSegment.findMany).mockResolvedValue([])
})

function form(overrides: Record<string, string> = {}, songs: [songId: string, segmentId: string][] = []) {
  const fd = new FormData()
  const fields = {
    url: 'https://drive.google.com/file/d/abc/view',
    title: ' Second set ',
    kind: 'SHOW',
    coverage: 'SET',
    setNumber: '2',
    recordedOn: '2026-11-07',
    gigId: 'gig-1',
    notes: '',
    ...overrides,
  }
  for (const [k, v] of Object.entries(fields)) fd.set(k, v)
  for (const [songId, segmentId] of songs) {
    fd.append('songIds', songId)
    fd.append('segmentIds', segmentId)
  }
  return fd
}

const created = () => vi.mocked(prisma.recording.create).mock.calls[0][0].data

describe('createRecording', () => {
  it('saves the link, details and songs in order, stamped with the band', async () => {
    await expect(createRecording(null, form({}, [['bs-2', ''], ['bs-1', ''], ['bs-2', '']]))).rejects.toThrow('REDIRECT:/recordings')
    expect(created()).toEqual({
      bandId: DEFAULT_BAND_ID,
      url: 'https://drive.google.com/file/d/abc/view',
      source: 'GOOGLE_DRIVE',
      externalId: 'abc',
      title: 'Second set',
      kind: 'SHOW',
      coverage: 'SET',
      setNumber: 2,
      recordedOn: new Date('2026-11-07T00:00:00Z'),
      gigId: 'gig-1',
      notes: null,
      showOnPublicSite: false,
      segments: {
        create: [
          { bandSongId: 'bs-2', order: 0 },
          { bandSongId: 'bs-1', order: 1 },
          { bandSongId: 'bs-2', order: 2 },
        ],
      },
    })
  })

  it('goes back to the gig when it was added from there, unless the gig was cleared', async () => {
    await expect(createRecording(null, form({ returnToGig: '1' }))).rejects.toThrow('REDIRECT:/gigs/gig-1')
    await expect(createRecording(null, form({ returnToGig: '1', gigId: '' }))).rejects.toThrow('REDIRECT:/recordings')
    expect(revalidatePath).toHaveBeenCalledWith('/gigs/[id]', 'page')
    expect(revalidatePath).toHaveBeenCalledWith('/songs/[id]', 'page')
  })

  it('publishes only when the box is checked', async () => {
    await expect(createRecording(null, form({ showOnPublicSite: 'on' }))).rejects.toThrow('REDIRECT')
    expect(created()).toMatchObject({ showOnPublicSite: true })
  })

  it('drops the gig unless it is a show, and the set number unless it is one set', async () => {
    await expect(createRecording(null, form({ kind: 'STUDIO', coverage: 'FULL' }))).rejects.toThrow('REDIRECT')
    expect(created()).toMatchObject({ gigId: null, setNumber: null })
  })

  it('allows a recording with no date', async () => {
    await expect(createRecording(null, form({ recordedOn: '' }))).rejects.toThrow('REDIRECT')
    expect(created()).toMatchObject({ recordedOn: null })
  })

  it.each([
    [{ url: 'javascript:alert(1)' }, 'Enter a full link, starting with https://.'],
    [{ title: '  ' }, 'Title is required.'],
    [{ kind: 'PARTY' }, 'Choose rehearsal, show or studio.'],
    [{ coverage: '' }, 'Choose what the recording covers.'],
    [{ setNumber: '' }, 'Enter which set this is.'],
    [{ setNumber: '1.5' }, 'Enter which set this is.'],
    [{ recordedOn: 'soon' }, 'Invalid date.'],
  ])('refuses %j', async (fields, error) => {
    expect(await createRecording(null, form(fields))).toEqual({ error })
    expect(prisma.recording.create).not.toHaveBeenCalled()
  })

  it("refuses another band's gig or song", async () => {
    vi.mocked(isOwned).mockResolvedValue(false)
    expect(await createRecording(null, form())).toEqual({ error: 'Gig not found.' })
    vi.mocked(isOwned).mockResolvedValue(true)
    vi.mocked(areOwned).mockResolvedValue(false)
    expect(await createRecording(null, form({}, [['theirs', '']]))).toEqual({ error: 'Song not found.' })
    expect(prisma.recording.create).not.toHaveBeenCalled()
  })

  it('explains a duplicate, and reports other failures plainly', async () => {
    vi.mocked(prisma.recording.create).mockRejectedValueOnce(Object.assign(new Error(), { code: 'P2002' }))
    expect(await createRecording(null, form())).toEqual({ error: 'That file is already in your recordings.' })
    vi.mocked(prisma.recording.create).mockRejectedValueOnce(new Error('down'))
    expect(await createRecording(null, form())).toEqual({ error: 'Failed to add recording.' })
  })
})

describe('updateRecording', () => {
  it('keeps the rows of songs that stay, removes the rest and adds new ones', async () => {
    vi.mocked(prisma.recordingSegment.findMany).mockResolvedValue([
      { id: 'seg-1', bandSongId: 'bs-1' },
      { id: 'seg-2', bandSongId: 'bs-2' },
    ] as never)
    await expect(updateRecording(null, form({ id: 'rec-1' }, [['bs-3', ''], ['bs-1', 'seg-1']]))).rejects.toThrow('REDIRECT:/recordings')
    expect(prisma.recording.update).toHaveBeenCalledWith({
      where: { id: 'rec-1' },
      data: expect.objectContaining({
        title: 'Second set',
        segments: {
          deleteMany: { id: { in: ['seg-2'] } },
          update: [{ where: { id: 'seg-1' }, data: { order: 1 } }],
          create: [{ bandSongId: 'bs-3', order: 0 }],
        },
      }),
    })
  })

  it('ignores a segment id that is not from this recording, or is for another song', async () => {
    vi.mocked(prisma.recordingSegment.findMany).mockResolvedValue([{ id: 'seg-1', bandSongId: 'bs-1' }] as never)
    await expect(updateRecording(null, form({ id: 'rec-1' }, [['bs-2', 'seg-1'], ['bs-1', 'elsewhere']]))).rejects.toThrow('REDIRECT')
    expect(vi.mocked(prisma.recording.update).mock.calls[0][0].data.segments).toEqual({
      deleteMany: { id: { in: ['seg-1'] } },
      update: [],
      create: [{ bandSongId: 'bs-2', order: 0 }, { bandSongId: 'bs-1', order: 1 }],
    })
  })

  it("refuses another band's recording", async () => {
    vi.mocked(isOwned).mockResolvedValue(false)
    expect(await updateRecording(null, form({ id: 'theirs' }))).toEqual({ error: 'Recording not found.' })
    expect(prisma.recording.update).not.toHaveBeenCalled()
  })
})

describe('deleteRecording', () => {
  it('hides the recording and frees its file to be added again', async () => {
    await deleteRecording('rec-1')
    expect(prisma.recording.update).toHaveBeenCalledWith({ where: { id: 'rec-1' }, data: { isActive: false, externalId: null } })
  })

  it("throws for another band's recording", async () => {
    vi.mocked(assertOwned).mockRejectedValue(new NotFoundError('recording'))
    await expect(deleteRecording('theirs')).rejects.toBeInstanceOf(NotFoundError)
    expect(prisma.recording.update).not.toHaveBeenCalled()
  })
})
