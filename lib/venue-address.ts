import type { Venue } from '@/lib/types'

// "1 Main St, Boca Raton, FL 33431", leaving out whatever is missing.
export function formatVenueAddress(
  venue: Pick<Venue, 'address' | 'city' | 'state' | 'postalCode'>
): string | null {
  const region = [venue.state, venue.postalCode].filter(Boolean).join(' ')
  return [venue.address, venue.city, region].filter(Boolean).join(', ') || null
}
