import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { ViewToggle } from './view-toggle'

vi.mock('next/link', () => ({
  default: ({ prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => (
    <a data-prefetch={String(prefetch)} {...props} />
  ),
}))

describe('ViewToggle', () => {
  it('never prefetches its links, because following one saves a cookie (#186)', () => {
    render(<ViewToggle current="month" />)

    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(3)
    for (const link of links) expect(link).toHaveAttribute('data-prefetch', 'false')
  })

  it('marks the active option and links the others to the preference route', () => {
    render(<ViewToggle current="month" />)

    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Month calendar')
    expect(screen.getByRole('link', { name: 'Compact list' })).toHaveAttribute('href', '/api/preferences?cookie=gigs-view&value=compact&redirect=%2Fgigs%3Fview%3Dcompact')
  })
})
