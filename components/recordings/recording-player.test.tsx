import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RecordingPlayer } from './recording-player'

const youtube = { title: 'Whole show', url: 'https://youtu.be/abc', source: 'YOUTUBE', externalId: 'abc' } as const
const drive = { title: 'Second set', url: 'https://drive.google.com/file/d/abc/view', source: 'GOOGLE_DRIVE', externalId: 'abc' } as const

describe('RecordingPlayer', () => {
  it('loads a YouTube player only after Play, and removes it on Close', async () => {
    const user = userEvent.setup()
    render(<RecordingPlayer recording={youtube} />)
    expect(screen.queryByTitle('Whole show')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Play Whole show' }))
    expect(screen.getByTitle('Whole show')).toHaveAttribute('src', expect.stringContaining('/embed/abc'))

    await user.click(screen.getByRole('button', { name: 'Close Whole show' }))
    expect(screen.queryByTitle('Whole show')).not.toBeInTheDocument()
  })

  it('keeps the link to YouTube next to the player', () => {
    render(<RecordingPlayer recording={youtube} />)
    expect(screen.getByRole('link', { name: 'Open in YouTube' })).toHaveAttribute('href', youtube.url)
  })

  it('sends Drive recordings to Drive instead of offering a player', () => {
    render(<RecordingPlayer recording={drive} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open in Drive' })).toHaveAttribute('href', drive.url)
  })
})
