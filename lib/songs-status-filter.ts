import { SONG_STATUS_LABELS, type SongStatus } from '@/lib/types'

// Not the original 'songs-status' name: that cookie could be set just by viewing the page (#184), so
// any value left in it can't be trusted to be something the user picked.
export const SONGS_STATUSES_COOKIE = 'songs-statuses'

export const SONG_STATUSES = Object.keys(SONG_STATUS_LABELS) as SongStatus[]

// Empty means no filter ("All"). Unknown values are dropped and the result is in display order.
export function parseStatusFilterValue(value: string | null | undefined): SongStatus[] {
  if (!value) return []
  const values = value.split(',').map((status) => status.trim())
  return SONG_STATUSES.filter((status) => values.includes(status))
}

// The URL wins over the cookie so a bookmarked link with an explicit ?status= shows the statuses it
// names; the cookie only fills in when there is no ?status= param.
export function resolveSongsStatusFilter(
  statusParam: string | null | undefined,
  cookieValue: string | null | undefined
): SongStatus[] {
  return parseStatusFilterValue(statusParam ?? cookieValue)
}
