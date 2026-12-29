import { describe, it, expect } from 'vitest'
import { describeCoverage, formatRecordedOn, formatTimestamp } from './recording-format'

describe('formatRecordedOn', () => {
  it('shows the calendar date whatever the time zone, or says there is none', () => {
    expect(formatRecordedOn({ recordedOn: new Date('2026-11-07T00:00:00Z') })).toBe('Nov 7, 2026')
    expect(formatRecordedOn({ recordedOn: null })).toBe('No date')
  })
})

describe('describeCoverage', () => {
  it('names the set, the full show or session, and nothing for individual songs', () => {
    expect(describeCoverage({ coverage: 'SET', setNumber: 2, kind: 'SHOW' })).toBe('Set 2')
    expect(describeCoverage({ coverage: 'FULL', setNumber: null, kind: 'SHOW' })).toBe('Full show')
    expect(describeCoverage({ coverage: 'FULL', setNumber: null, kind: 'REHEARSAL' })).toBe('Full session')
    expect(describeCoverage({ coverage: 'SONGS', setNumber: null, kind: 'SHOW' })).toBeNull()
  })
})

describe('formatTimestamp', () => {
  it.each([
    [0, '0:00'],
    [95, '1:35'],
    [3600, '1:00:00'],
    [3905, '1:05:05'],
  ])('formats %i seconds as %s', (seconds, text) => {
    expect(formatTimestamp(seconds)).toBe(text)
  })
})
