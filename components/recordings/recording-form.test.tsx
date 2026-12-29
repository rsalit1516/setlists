import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RecordingForm } from './recording-form'
import type { Recording } from '@/lib/types'

const songs = [
  { id: 'bs-1', title: 'Bertha' },
  { id: 'bs-2', title: 'Jack Straw' },
]
const gigs = [{ id: 'gig-1', date: new Date('2026-11-07T12:00:00'), venue: { name: 'The Tavern' } }]

const recording: Recording = {
  id: 'rec-1',
  title: 'Medley',
  url: 'https://youtu.be/abc',
  source: 'YOUTUBE',
  externalId: 'abc',
  kind: 'SHOW',
  coverage: 'SET',
  setNumber: 2,
  recordedOn: new Date('2026-11-07T00:00:00Z'),
  notes: null,
  showOnPublicSite: true,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  gigId: 'gig-gone',
  gig: { id: 'gig-gone', date: new Date('2026-01-02T12:00:00'), venue: { name: 'Old Hall' } },
  segments: [
    { id: 'seg-1', order: 0, startSeconds: null, songId: 'bs-1', title: 'Bertha' },
    { id: 'seg-2', order: 1, startSeconds: 95, songId: 'bs-2', title: 'Jack Straw' },
  ],
}

const action = vi.fn()
beforeEach(() => action.mockReset().mockResolvedValue(null))

const submitted = () => action.mock.calls[0][1] as FormData

describe('RecordingForm', () => {
  it('asks for a gig only for shows and a set number only for one set', async () => {
    const user = userEvent.setup()
    render(<RecordingForm gigs={gigs} songs={songs} action={action} />)
    expect(screen.queryByRole('combobox', { name: 'Gig' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Set number')).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Show'))
    await user.click(screen.getByLabelText('One set'))
    expect(screen.getByRole('combobox', { name: 'Gig' })).toBeInTheDocument()
    expect(screen.getByLabelText('Set number')).toHaveValue(1)
  })

  it("fills in the gig and its date when added from a gig's page", async () => {
    const user = userEvent.setup()
    render(<RecordingForm gigs={gigs} songs={songs} fromGig={gigs[0]} action={action} />)
    await user.type(screen.getByLabelText(/link/), 'https://youtu.be/abc')
    await user.type(screen.getByLabelText('Title'), 'Set one')
    await user.click(screen.getByRole('button', { name: 'Add Recording' }))
    expect(Object.fromEntries(submitted())).toMatchObject({ kind: 'SHOW', gigId: 'gig-1', recordedOn: '2026-11-07', returnToGig: '1' })
    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/gigs/gig-1')
  })

  it('is off the website by default', () => {
    render(<RecordingForm gigs={gigs} songs={songs} action={action} />)
    expect(screen.getByRole('checkbox', { name: /website/ })).not.toBeChecked()
  })

  it('adds songs by search, allows repeats and submits them in order', async () => {
    const user = userEvent.setup()
    render(<RecordingForm gigs={gigs} songs={songs} action={action} />)
    await user.type(screen.getByLabelText(/link/), 'https://youtu.be/abc')
    await user.type(screen.getByLabelText('Title'), 'Medley')

    const search = screen.getByLabelText('Find a song to add')
    await user.type(search, 'bert')
    await user.click(within(screen.getByRole('list', { name: 'Matching songs' })).getByRole('button', { name: 'Bertha' }))
    await user.type(search, 'jack{Enter}')
    await user.type(search, 'bertha{Enter}')
    expect(action).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Add Recording' }))
    expect(submitted().getAll('songIds')).toEqual(['bs-1', 'bs-2', 'bs-1'])
    expect(submitted().getAll('segmentIds')).toEqual(['', '', ''])
  })

  it('keeps segment ids with their songs when reordering, and keeps a deleted gig linked', async () => {
    const user = userEvent.setup()
    render(<RecordingForm gigs={gigs} songs={songs} recording={recording} action={action} />)
    expect(screen.getByRole('combobox', { name: 'Gig' })).toHaveTextContent('Old Hall')

    await user.click(screen.getByRole('button', { name: 'Move Jack Straw up' }))
    await user.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(submitted().getAll('songIds')).toEqual(['bs-2', 'bs-1'])
    expect(submitted().getAll('segmentIds')).toEqual(['seg-2', 'seg-1'])
    expect(submitted().get('gigId')).toBe('gig-gone')
    expect(submitted().get('recordedOn')).toBe('2026-11-07')
  })

  it('removes a song', async () => {
    const user = userEvent.setup()
    render(<RecordingForm gigs={gigs} songs={songs} recording={recording} action={action} />)
    await user.click(screen.getByRole('button', { name: 'Remove Bertha' }))
    await user.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(submitted().getAll('segmentIds')).toEqual(['seg-2'])
  })

  it('shows a server error without losing what was typed', async () => {
    action.mockResolvedValue({ error: 'That file is already in your recordings.' })
    const user = userEvent.setup()
    render(<RecordingForm gigs={gigs} songs={songs} action={action} />)
    await user.type(screen.getByLabelText(/link/), 'https://youtu.be/abc')
    await user.type(screen.getByLabelText('Title'), 'Typed title')
    await user.click(screen.getByRole('button', { name: 'Add Recording' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('already in your recordings')
    expect(screen.getByLabelText('Title')).toHaveValue('Typed title')
  })
})
