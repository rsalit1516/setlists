import { describe, it, expect } from 'vitest'
import { formatVenueAddress } from './venue-address'

const venue = { address: '1 Main St', city: 'Boca Raton', state: 'FL', postalCode: '33431' }

describe('formatVenueAddress', () => {
  it('joins the parts into one line', () => {
    expect(formatVenueAddress(venue)).toBe('1 Main St, Boca Raton, FL 33431')
  })

  it('shows an older venue, whose address is all in one field, unchanged', () => {
    const old = { address: '1 Main St, Boca Raton, FL 33431', city: null, state: null, postalCode: null }
    expect(formatVenueAddress(old)).toBe('1 Main St, Boca Raton, FL 33431')
  })

  it('skips missing parts and returns null when there are none', () => {
    expect(formatVenueAddress({ ...venue, address: null, postalCode: null })).toBe('Boca Raton, FL')
    expect(formatVenueAddress({ address: null, city: null, state: null, postalCode: null })).toBeNull()
  })
})
