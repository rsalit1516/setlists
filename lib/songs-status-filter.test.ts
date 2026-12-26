import { describe, it, expect } from 'vitest'
import { parseStatusFilterValue, resolveSongsStatusFilter } from './songs-status-filter'

describe('parseStatusFilterValue', () => {
  it('reads several statuses, in display order', () => {
    expect(parseStatusFilterValue('WISH, READY')).toEqual(['READY', 'WISH'])
  })

  it('drops unknown values, including the old ALL', () => {
    expect(parseStatusFilterValue('READY,bogus')).toEqual(['READY'])
    expect(parseStatusFilterValue('ALL')).toEqual([])
  })

  it('treats a missing or empty value as no filter', () => {
    expect(parseStatusFilterValue(null)).toEqual([])
    expect(parseStatusFilterValue(undefined)).toEqual([])
    expect(parseStatusFilterValue('')).toEqual([])
  })
})

describe('resolveSongsStatusFilter', () => {
  it('prefers the URL param over the cookie', () => {
    expect(resolveSongsStatusFilter('READY', 'WISH')).toEqual(['READY'])
  })

  it('falls back to the cookie when the URL param is absent', () => {
    expect(resolveSongsStatusFilter(undefined, 'WISH,SHELVED')).toEqual(['WISH', 'SHELVED'])
  })

  it('treats an explicit empty URL param as no filter, not "fall back to cookie"', () => {
    expect(resolveSongsStatusFilter('', 'WISH')).toEqual([])
  })
})
