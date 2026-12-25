import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SongForm } from './song-form'
import type { SongActionState } from '@/app/songs/actions'
import type { Song } from '@/lib/types'

vi.mock('@/components/songs/lyrics-editor', () => ({ LyricsEditor: () => null }))
vi.mock('@/components/songs/find-lyrics-button', () => ({ FindLyricsButton: () => null }))

const song: Song = {
  id: 'bs-1',
  title: 'Wonderwall',
  artist: null,
  key: null,
  singer: null,
  status: 'READY',
  keyboardRequired: false,
  performanceNotes: 'Solos:\n1. Guitar\n2. Keys',
  durationSeconds: null,
  bpm: null,
  lyricsUrl: null,
  chartsUrl: null,
  lyrics: null,
  lyricsSource: null,
  lyricsSourceUrl: null,
  lyricsImportedAt: null,
  lyricsUpdatedAt: null,
  chartFileUrl: null,
  chartFileType: null,
  chartFileName: null,
  isActive: true,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  ownerBandId: null,
  genres: [],
}

const notesBox = () => screen.getByRole('textbox', { name: 'Performance notes' })

describe('SongForm performance notes', () => {
  it('starts blank on a new song, with a hint', () => {
    render(<SongForm genres={[]} action={vi.fn()} />)
    expect(notesBox()).toHaveValue('')
    expect(notesBox()).toHaveAccessibleDescription('Solo order, form, cues')
  })

  it('shows saved notes with their line breaks', () => {
    render(<SongForm song={song} genres={[]} action={vi.fn()} />)
    expect(notesBox()).toHaveValue('Solos:\n1. Guitar\n2. Keys')
  })

  it('submits what was typed, and keeps it when the save is rejected', async () => {
    const user = userEvent.setup()
    const action = vi.fn<(state: SongActionState, formData: FormData) => Promise<SongActionState>>(async () => ({
      error: 'BPM must be between 30 and 300.',
    }))
    render(<SongForm song={song} genres={[]} action={action} />)

    await user.clear(notesBox())
    await user.type(notesBox(), 'Cold ending')
    await user.click(screen.getByRole('button', { name: 'Save Changes' }))

    expect(await screen.findByText('BPM must be between 30 and 300.')).toBeInTheDocument()
    expect(action.mock.calls[0][1].get('performanceNotes')).toBe('Cold ending')
    expect(notesBox()).toHaveValue('Cold ending')
  })
})
