import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { StaleWindowToggle } from './stale-window-toggle'

vi.mock('next/link', () => ({
  default: ({ prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => (
    <a data-prefetch={String(prefetch)} {...props} />
  ),
}))

describe('StaleWindowToggle', () => {
  it('never prefetches its links, because following one saves a cookie (#186)', () => {
    render(<StaleWindowToggle active={10} />)

    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(3)
    for (const link of links) expect(link).toHaveAttribute('data-prefetch', 'false')
  })

  it('marks the active option and links the others to the preference route', () => {
    render(<StaleWindowToggle active={10} />)

    expect(screen.getByRole('link', { current: true })).toHaveTextContent('Last 10')
    expect(screen.getByRole('link', { name: 'Last 5' })).toHaveAttribute('href', '/api/preferences?cookie=stats-stale-window&value=5&redirect=%2Fstats%3Fwindow%3D5%23stale-ready')
  })
})
