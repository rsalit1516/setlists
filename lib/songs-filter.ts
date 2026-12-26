import type { SongStatus } from '@/lib/types'

type FilterableSong = { status: SongStatus; genres: { id: string }[] }

// Values within a filter are OR-ed, the two filters are AND-ed, and an empty filter matches everything.
export function filterSongs<T extends FilterableSong>(songs: T[], statuses: SongStatus[], genreIds: string[]): T[] {
  return songs.filter(
    (song) =>
      (statuses.length === 0 || statuses.includes(song.status)) &&
      (genreIds.length === 0 || song.genres.some((genre) => genreIds.includes(genre.id)))
  )
}

// Each count applies the other filter but not its own, so it says what ticking that option would match.
export function countSongsByStatus(songs: FilterableSong[], status: SongStatus, genreIds: string[]): number {
  return filterSongs(songs, [status], genreIds).length
}

export function countSongsByGenre(songs: FilterableSong[], genreId: string, statuses: SongStatus[]): number {
  return filterSongs(songs, statuses, [genreId]).length
}
