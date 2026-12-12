import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import { EditFinancialsForm } from './edit-financials-form'
import type { GigWithDetails } from '@/lib/types'

function renderForm(showOnPublicSite: boolean) {
  const gig = { id: 'gig-1', date: new Date('2026-05-01T12:00:00Z'), showOnPublicSite } as GigWithDetails
  const { container } = render(<EditFinancialsForm gig={gig} action={vi.fn()} />)
  return new FormData(container.querySelector('form')!)
}

// updateGig writes every field, so saving a payment must not change who can see the gig.
describe('EditFinancialsForm', () => {
  it('carries the website setting through unchanged', () => {
    expect(renderForm(true).get('showOnPublicSite')).toBe('on')
    expect(renderForm(false).get('showOnPublicSite')).toBeNull()
  })
})
