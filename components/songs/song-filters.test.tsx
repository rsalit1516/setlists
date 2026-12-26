import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SongFilters } from './song-filters'
import { saveSongsFilters } from '@/app/songs/actions'

const replace = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }))
vi.mock('@/app/songs/actions', () => ({ saveSongsFilters: vi.fn() }))

const statusOptions = [
  { value: 'READY', label: 'Ready', count: 8 },
  { value: 'IN_PROGRESS', label: 'In Progress', count: 2 },
  { value: 'WISH', label: 'Wish', count: 4 },
]
const genreOptions = [{ value: 'g-1', label: 'Blues', count: 3 }]

function renderFilters(statuses: string[] = [], genreIds: string[] = [], shown = 14) {
  render(
    <SongFilters
      statusOptions={statusOptions}
      genreOptions={genreOptions}
      statuses={statuses}
      genreIds={genreIds}
      shown={shown}
      total={14}
    />
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(saveSongsFilters).mockResolvedValue(undefined)
  window.history.replaceState(null, '', '/songs')
})

describe('SongFilters', () => {
  it('shows All for both filters by default, with no Clear button', () => {
    renderFilters()

    expect(screen.getByRole('button', { name: 'Status: All' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Genre: All' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('14 songs')
  })

  it('names up to two selections and counts more than that', () => {
    renderFilters(['READY', 'WISH'], [], 12)
    expect(screen.getByRole('button', { name: 'Status: Ready, Wish' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('12 of 14 songs')

    renderFilters(['READY', 'IN_PROGRESS', 'WISH'])
    expect(screen.getByRole('button', { name: 'Status: 3 selected' })).toBeInTheDocument()
  })

  it('adds a status, keeps the genre selection, and leaves the menu open', async () => {
    renderFilters(['READY'], ['g-1'])

    await userEvent.click(screen.getByRole('button', { name: 'Status: Ready' }))
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: /Wish/ }))

    expect(saveSongsFilters).toHaveBeenCalledWith(['READY', 'WISH'], ['g-1'])
    expect(screen.getByRole('menuitemcheckbox', { name: /Wish/ })).toBeInTheDocument()
  })

  it('returns to All when the last choice is unticked', async () => {
    renderFilters([], ['g-1'])

    await userEvent.click(screen.getByRole('button', { name: 'Genre: Blues' }))
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: /Blues/ }))

    expect(saveSongsFilters).toHaveBeenCalledWith([], [])
  })

  it('keeps earlier ticks when a second one lands before the first is saved', async () => {
    vi.mocked(saveSongsFilters).mockReturnValue(new Promise(() => {}))
    renderFilters()

    await userEvent.click(screen.getByRole('button', { name: 'Status: All' }))
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: /Ready/ }))
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: /Wish/ }))

    expect(saveSongsFilters).toHaveBeenLastCalledWith(['READY', 'WISH'], [])
  })

  it('clears both filters at once', async () => {
    renderFilters(['READY'], ['g-1'])

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(saveSongsFilters).toHaveBeenCalledWith([], [])
    expect(replace).not.toHaveBeenCalled()
  })

  it('drops filters from the URL after a change, so they do not override it', async () => {
    window.history.replaceState(null, '', '/songs?status=READY')
    renderFilters(['READY'])

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/songs', { scroll: false }))
  })
})
