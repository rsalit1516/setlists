import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SongRecordings } from './song-recordings'
import type { Recording } from '@/lib/types'

const show: Recording = {
  id: 'rec-1',
  title: 'Whole show',
  url: 'https://youtu.be/abc',
  source: 'YOUTUBE',
  externalId: 'abc',
  kind: 'SHOW',
  coverage: 'FULL',
  setNumber: null,
  recordedOn: new Date('2026-11-07T00:00:00Z'),
  notes: null,
  showOnPublicSite: false,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  gigId: 'gig-1',
  gig: { id: 'gig-1', date: new Date('2026-11-07T12:00:00'), venue: { name: 'The Tavern' } },
  segments: [
    { id: 'seg-1', order: 0, startSeconds: 95, songId: 'bs-1', title: 'Bertha' },
    { id: 'seg-2', order: 1, startSeconds: 400, songId: 'bs-2', title: 'Jack Straw' },
    { id: 'seg-3', order: 2, startSeconds: 3905, songId: 'bs-1', title: 'Bertha' },
  ],
}

describe('SongRecordings', () => {
  it('shows date, kind, a link to the gig, and only this song’s start times', () => {
    render(<SongRecordings songId="bs-1" recordings={[show]} />)
    const item = screen.getByRole('listitem')
    expect(item).toHaveTextContent('Nov 7, 2026')
    expect(item).toHaveTextContent('Show · The Tavern · Full show')
    expect(screen.getByRole('link', { name: 'The Tavern' })).toHaveAttribute('href', '/gigs/gig-1')
    expect(screen.getByText('Starts at 1:35 and 1:05:05')).toBeInTheDocument()
  })

  it('plays from where the song first starts', async () => {
    render(<SongRecordings songId="bs-1" recordings={[show]} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Play Whole show' }))
    expect(screen.getByTitle('Whole show')).toHaveAttribute('src', expect.stringContaining('start=95'))
  })

  it('leaves out the gig and start time when they are unknown', () => {
    const rehearsal: Recording = {
      ...show,
      kind: 'REHEARSAL',
      coverage: 'SONGS',
      recordedOn: null,
      gigId: null,
      gig: null,
      segments: [{ ...show.segments[0], startSeconds: null }],
    }
    render(<SongRecordings songId="bs-1" recordings={[rehearsal]} />)
    expect(screen.getByText('No date')).toBeInTheDocument()
    expect(screen.getByText('Rehearsal')).toBeInTheDocument()
    expect(screen.queryByText(/Starts at/)).not.toBeInTheDocument()
  })

  it('says so when there are none', () => {
    render(<SongRecordings songId="bs-1" recordings={[]} />)
    expect(screen.getByText('No recordings of this song yet.')).toBeInTheDocument()
  })
})
