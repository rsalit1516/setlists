import { describe, it, expect } from 'vitest'
import { countSongsByGenre, countSongsByStatus, filterSongs } from './songs-filter'

const rock = { id: 'rock' }
const blues = { id: 'blues' }
const songs = [
  { id: 'a', status: 'READY' as const, genres: [rock] },
  { id: 'b', status: 'READY' as const, genres: [blues] },
  { id: 'c', status: 'WISH' as const, genres: [rock, blues] },
  { id: 'd', status: 'SHELVED' as const, genres: [] },
]

function ids(result: { id: string }[]) {
  return result.map((song) => song.id)
}

describe('filterSongs', () => {
  it('returns every song when nothing is selected', () => {
    expect(ids(filterSongs(songs, [], []))).toEqual(['a', 'b', 'c', 'd'])
  })

  it('matches any of the values within one filter', () => {
    expect(ids(filterSongs(songs, ['READY', 'SHELVED'], []))).toEqual(['a', 'b', 'd'])
    expect(ids(filterSongs(songs, [], ['rock', 'blues']))).toEqual(['a', 'b', 'c'])
  })

  it('requires both filters to match when both are set', () => {
    expect(ids(filterSongs(songs, ['READY'], ['rock']))).toEqual(['a'])
    expect(filterSongs(songs, ['SHELVED'], ['rock'])).toEqual([])
  })
})

describe('option counts', () => {
  it('counts a status within the selected genres', () => {
    expect(countSongsByStatus(songs, 'READY', [])).toBe(2)
    expect(countSongsByStatus(songs, 'READY', ['rock'])).toBe(1)
  })

  it('counts a genre within the selected statuses', () => {
    expect(countSongsByGenre(songs, 'blues', [])).toBe(2)
    expect(countSongsByGenre(songs, 'blues', ['WISH'])).toBe(1)
  })
})
