import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PerformanceView } from './performance-view'
import type { GigPerformanceData } from '@/lib/types'

const gig: GigPerformanceData = {
  id: 'gig-1',
  date: new Date('2026-07-01'),
  venue: { name: 'The Fillmore' },
  items: [
    {
      id: 'item-1',
      order: 0,
      section: 'MAIN',
      setNumber: 1,
      song: {
        title: 'Friend of the Devil',
        key: 'G',
        bpm: 108,
        // Mirrors what getGigForPerformance actually hands this component:
        // already-sanitized HTML (see lib/services/gigs.ts), one <p> per line.
        lyrics: '<p>She\'s got a "cheap sunglasses" line</p><p>And a second line, don\'t stop</p>',
        chartFileUrl: null,
        chartFileType: null,
        performanceNotes: null,
      },
    },
    {
      id: 'item-2',
      order: 1,
      section: 'MAIN',
      setNumber: 1,
      song: {
        title: 'Bertha',
        key: 'A',
        bpm: null,
        lyrics: null,
        chartFileUrl: 'https://blob.example.com/charts/bertha.pdf',
        chartFileType: 'application/pdf',
        performanceNotes: null,
      },
    },
  ],
}

beforeEach(() => {
  // jsdom has no layout or ResizeObserver; the real one reports once as soon as it observes.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: () => void) {}
      observe() {
        this.callback()
      }
      disconnect() {}
    }
  )
  vi.stubGlobal('navigator', {
    ...navigator,
    serviceWorker: { register: vi.fn().mockResolvedValue(undefined) },
  })
  vi.stubGlobal('caches', {
    open: vi.fn().mockResolvedValue({
      match: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockResolvedValue(undefined),
    }),
  })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, clone: () => ({}) }))
})

describe('PerformanceView', () => {
  it('runs the offline pre-flight cache pass, then renders the first song lyrics with quotes and line breaks preserved', async () => {
    render(<PerformanceView gig={gig} />)
    expect(await screen.findByRole('heading', { name: 'Friend of the Devil' })).toBeInTheDocument()
    expect(screen.getByText(/cheap sunglasses/)).toBeInTheDocument()
    expect(screen.getByText(/don't stop/)).toBeInTheDocument()
  })

  it('shows the BPM in the header only for songs that have one', async () => {
    render(<PerformanceView gig={gig} />)
    expect(await screen.findByText('108 BPM')).toBeInTheDocument()

    fireEvent.click(screen.getAllByText('Next ▶')[0])
    expect(screen.queryByText(/BPM/)).not.toBeInTheDocument()
  })

  it('stops the metronome when the song changes, and Space on its button does not advance the song', async () => {
    vi.stubGlobal(
      'AudioContext',
      class {
        currentTime = 0
        resume = vi.fn().mockResolvedValue(undefined)
        close = vi.fn().mockResolvedValue(undefined)
      }
    )
    const bothWithBpm: GigPerformanceData = {
      ...gig,
      items: gig.items.map((item) => ({ ...item, song: { ...item.song, bpm: 100 } })),
    }
    render(<PerformanceView gig={bothWithBpm} />)
    await screen.findByRole('heading', { name: 'Friend of the Devil' })

    fireEvent.click(screen.getByRole('button', { name: /start metronome/i }))
    const stop = screen.getByRole('button', { name: /stop metronome/i })

    fireEvent.keyDown(stop, { key: ' ' })
    expect(screen.getByRole('heading', { name: 'Friend of the Devil' })).toBeInTheDocument()

    fireEvent.click(screen.getAllByText('Next ▶')[0])
    expect(screen.getByRole('heading', { name: 'Bertha' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /start metronome/i })).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('renders sanitized lyrics HTML as real markup, not escaped text', async () => {
    const { container } = render(<PerformanceView gig={gig} />)
    await screen.findByRole('heading', { name: 'Friend of the Devil' })
    const paragraphs = container.querySelectorAll('.rich-text-content p')
    expect(paragraphs).toHaveLength(2)
    expect(paragraphs[0].textContent).toContain('cheap sunglasses')
    expect(paragraphs[1].textContent).toContain("don't stop")
  })

  it('disables Prev on the first song and advances to the next song on Next', async () => {
    render(<PerformanceView gig={gig} />)
    await screen.findByRole('heading', { name: 'Friend of the Devil' })

    const prevButtons = screen.getAllByText('◀ Prev')
    expect(prevButtons[0]).toBeDisabled()

    fireEvent.click(screen.getAllByText('Next ▶')[0])

    expect(screen.getByRole('heading', { name: 'Bertha' })).toBeInTheDocument()
    expect(screen.getByText('2 / 2')).toBeInTheDocument()
  })

  it('switches to the chart view automatically when a song has no lyrics', async () => {
    render(<PerformanceView gig={gig} />)
    await screen.findByRole('heading', { name: 'Friend of the Devil' })

    fireEvent.click(screen.getAllByText('Next ▶')[0])
    const iframe = screen.getByTitle('Bertha')
    expect(iframe).toHaveAttribute('src', 'https://blob.example.com/charts/bertha.pdf')
  })

  it('toggles between lyrics and chart tabs', async () => {
    const gigWithBoth: GigPerformanceData = {
      ...gig,
      items: [
        {
          ...gig.items[0],
          song: {
            ...gig.items[0].song,
            chartFileUrl: 'https://blob.example.com/charts/fotd.png',
            chartFileType: 'image/png',
            performanceNotes: null,
          },
        },
      ],
    }
    render(<PerformanceView gig={gigWithBoth} />)
    expect(await screen.findByText(/cheap sunglasses/)).toBeInTheDocument()

    fireEvent.click(screen.getByText('Chart'))
    expect(screen.getByAltText('Friend of the Devil')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Lyrics'))
    expect(screen.getByText(/cheap sunglasses/)).toBeInTheDocument()
  })

  it('shows the chart immediately when the first-loaded song has only a chart (no lyrics)', async () => {
    const chartOnlyGig: GigPerformanceData = {
      ...gig,
      items: [
        {
          id: 'item-1',
          order: 0,
          section: 'MAIN',
          setNumber: 1,
          song: {
            title: 'Bertha',
            key: 'A',
            bpm: null,
            lyrics: null,
            chartFileUrl: 'https://blob.example.com/charts/bertha.pdf',
            chartFileType: 'application/pdf',
            performanceNotes: null,
          },
        },
      ],
    }
    render(<PerformanceView gig={chartOnlyGig} />)
    await screen.findByRole('heading', { name: 'Bertha' })

    expect(screen.getByTitle('Bertha')).toHaveAttribute('src', 'https://blob.example.com/charts/bertha.pdf')
    expect(screen.queryByText('No lyrics or chart for this song.')).not.toBeInTheDocument()
    expect(screen.queryByText('No chart uploaded for this song.')).not.toBeInTheDocument()
  })

  it('always shows both tabs and a distinct empty state per tab when content is missing', async () => {
    const emptyGig: GigPerformanceData = {
      ...gig,
      items: [
        {
          id: 'item-1',
          order: 0,
          section: 'MAIN',
          setNumber: 1,
          song: { title: 'Silent Song', key: null, bpm: null, lyrics: null, chartFileUrl: null, chartFileType: null, performanceNotes: null },
        },
      ],
    }
    render(<PerformanceView gig={emptyGig} />)
    await screen.findByRole('heading', { name: 'Silent Song' })

    expect(screen.getByText('Lyrics')).toBeInTheDocument()
    expect(screen.getByText('Chart')).toBeInTheDocument()
    expect(screen.getByText('No lyrics for this song.')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Chart'))
    expect(screen.getByText('No chart uploaded for this song.')).toBeInTheDocument()
  })

  it('flags auto-imported lyrics as not yet reviewed, and shows no flag otherwise', async () => {
    const importedGig: GigPerformanceData = {
      ...gig,
      items: gig.items.map((item, i) =>
        i === 0 ? { ...item, song: { ...item.song, lyrics: '<p>Imported</p>', lyricsSource: 'IMPORTED' } } : item
      ),
    }
    const { unmount } = render(<PerformanceView gig={importedGig} />)
    await screen.findByRole('heading', { name: 'Friend of the Devil' })
    expect(screen.getByText(/not yet reviewed by the band/)).toBeInTheDocument()
    unmount()

    render(<PerformanceView gig={gig} />)
    await screen.findByRole('heading', { name: 'Friend of the Devil' })
    expect(screen.queryByText(/not yet reviewed by the band/)).not.toBeInTheDocument()
  })

  it('jumps to a song selected from the desktop sidebar', async () => {
    const threeSongGig: GigPerformanceData = {
      ...gig,
      items: [
        ...gig.items,
        {
          id: 'item-3',
          order: 2,
          section: 'MAIN',
          setNumber: 1,
          song: { title: 'Sugar Magnolia', key: 'G', bpm: null, lyrics: '<p>Sunshine daydream</p>', chartFileUrl: null, chartFileType: null, performanceNotes: null },
        },
      ],
    }
    render(<PerformanceView gig={threeSongGig} />)
    await screen.findByRole('heading', { name: 'Friend of the Devil' })

    const desktopSidebar = screen.getByTestId('performance-sidebar-desktop')
    fireEvent.click(within(desktopSidebar).getByRole('button', { name: /Sugar Magnolia/ }))

    expect(screen.getByRole('heading', { name: 'Sugar Magnolia' })).toBeInTheDocument()
    expect(screen.getByText('3 / 3')).toBeInTheDocument()
  })

  it('opens the mobile song list via the toggle button, jumps to a song, and auto-closes', async () => {
    render(<PerformanceView gig={gig} />)
    await screen.findByRole('heading', { name: 'Friend of the Devil' })

    const mobileSidebar = screen.getByTestId('performance-sidebar-mobile')
    expect(mobileSidebar).toHaveAttribute('aria-hidden', 'true')

    fireEvent.click(screen.getByLabelText('Show song list'))
    expect(mobileSidebar).toHaveAttribute('aria-hidden', 'false')

    fireEvent.click(within(mobileSidebar).getByRole('button', { name: /Bertha/ }))

    expect(screen.getByRole('heading', { name: 'Bertha' })).toBeInTheDocument()
    expect(mobileSidebar).toHaveAttribute('aria-hidden', 'true')
  })

  it('closes the mobile song list when the backdrop is tapped, without navigating', async () => {
    render(<PerformanceView gig={gig} />)
    await screen.findByRole('heading', { name: 'Friend of the Devil' })

    fireEvent.click(screen.getByLabelText('Show song list'))
    const mobileSidebar = screen.getByTestId('performance-sidebar-mobile')
    expect(mobileSidebar).toHaveAttribute('aria-hidden', 'false')

    fireEvent.click(screen.getByTestId('performance-sidebar-backdrop'))

    expect(mobileSidebar).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('heading', { name: 'Friend of the Devil' })).toBeInTheDocument()
  })

  it('shows an empty-state message when the setlist has no songs', () => {
    render(<PerformanceView gig={{ ...gig, items: [] }} />)
    expect(screen.getByText('This setlist has no songs yet.')).toBeInTheDocument()
  })
})

describe('PerformanceView notes panel', () => {
  const withNotes = (...notes: (string | null)[]): GigPerformanceData => ({
    ...gig,
    items: notes.map((performanceNotes, i) => ({
      ...gig.items[0],
      id: `item-${i + 1}`,
      order: i,
      song: { ...gig.items[0].song, title: `Song ${i + 1}`, performanceNotes },
    })),
  })
  const panel = () => screen.queryByRole('region', { name: 'Performance notes' })
  const heading = (name: string) => screen.getByRole('heading', { name })

  it('shows notes with their line breaks on both tabs', () => {
    render(<PerformanceView gig={withNotes('Solos:\n1. Guitar')} />)
    const text = () => screen.getByRole('group', { name: 'Notes text' })
    expect(text().textContent).toBe('Solos:\n1. Guitar')
    expect(text()).toHaveClass('whitespace-pre-wrap')

    fireEvent.click(screen.getByText('Chart'))
    expect(text().textContent).toBe('Solos:\n1. Guitar')
  })

  it('fades the bottom edge and says "More" only while there are more notes below', () => {
    const scrollHeight = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(300)
    const clientHeight = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
    const text = () => screen.getByRole('group', { name: 'Notes text' })
    const { unmount } = render(<PerformanceView gig={withNotes('Long notes')} />)
    expect(text().className).toContain('mask-b-from')
    expect(screen.getByText('More ↓')).toBeInTheDocument()

    text().scrollTop = 200
    fireEvent.scroll(text())
    expect(text().className).not.toContain('mask-b-from')
    expect(screen.queryByText('More ↓')).not.toBeInTheDocument()
    unmount()

    scrollHeight.mockReturnValue(100)
    render(<PerformanceView gig={withNotes('Short')} />)
    expect(text().className).not.toContain('mask-b-from')
    expect(screen.queryByText('More ↓')).not.toBeInTheDocument()
    scrollHeight.mockRestore()
    clientHeight.mockRestore()
  })

  it('shows no panel for a song without notes', () => {
    render(<PerformanceView gig={withNotes(null)} />)
    expect(panel()).not.toBeInTheDocument()
  })

  it('stays collapsed across songs, including past one without notes', async () => {
    const user = userEvent.setup()
    render(<PerformanceView gig={withNotes('First cue', null, 'Third cue')} />)

    await user.click(screen.getByRole('button', { name: 'Notes' }))
    expect(screen.queryByText('First cue')).not.toBeInTheDocument()

    await user.click(screen.getByText('Next ▶'))
    expect(panel()).not.toBeInTheDocument()
    await user.click(screen.getByText('Next ▶'))
    expect(screen.queryByText('Third cue')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Notes', expanded: false }))
    expect(screen.getByText('Third cue')).toBeInTheDocument()
  })

  it('ignores swipes that start on the panel, but not on the lyrics', () => {
    render(<PerformanceView gig={withNotes('First cue', 'Second cue')} />)
    const swipeLeft = (el: Element) => {
      fireEvent.touchStart(el, { touches: [{ clientX: 300 }] })
      fireEvent.touchEnd(el, { changedTouches: [{ clientX: 100 }] })
    }
    swipeLeft(screen.getByText('First cue'))
    expect(heading('Song 1')).toBeInTheDocument()

    swipeLeft(screen.getByText(/cheap sunglasses/))
    expect(heading('Song 2')).toBeInTheDocument()
  })

  it('keeps arrow keys and Space in the panel while it has keyboard focus', async () => {
    const user = userEvent.setup()
    render(<PerformanceView gig={withNotes('First cue', 'Second cue')} />)

    screen.getByRole('group', { name: 'Notes text' }).focus()
    await user.keyboard('{ArrowRight} ')
    expect(heading('Song 1')).toBeInTheDocument()

    screen.getByRole('button', { name: 'Notes' }).focus()
    await user.keyboard(' ')
    expect(heading('Song 1')).toBeInTheDocument()
    expect(screen.queryByText('First cue')).not.toBeInTheDocument()
  })

  it('gives the keys back to song navigation after the panel is tapped, so foot pedals keep working', async () => {
    const user = userEvent.setup()
    render(<PerformanceView gig={withNotes('First cue', 'Second cue', 'Third cue')} />)

    await user.click(screen.getByText('First cue'))
    expect(heading('Song 1')).toBeInTheDocument()
    await user.keyboard('{ArrowRight}')
    expect(heading('Song 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Notes' }))
    await user.keyboard('{ArrowRight}')
    expect(heading('Song 3')).toBeInTheDocument()
  })
})
