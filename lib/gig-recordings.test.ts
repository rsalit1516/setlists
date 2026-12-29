import { describe, it, expect } from 'vitest'
import { groupGigRecordings } from './gig-recordings'
import type { Recording } from './types'

const rec = (id: string, coverage: Recording['coverage'], setNumber: number | null = null) =>
  ({ id, coverage, setNumber }) as Recording

describe('groupGigRecordings', () => {
  it('puts sets first in number order, then the full show, then songs', () => {
    const groups = groupGigRecordings([
      rec('full', 'FULL'),
      rec('song', 'SONGS'),
      rec('second', 'SET', 2),
      rec('first-a', 'SET', 1),
      rec('first-b', 'SET', 1),
    ])
    expect(groups.map((g) => [g.label, g.recordings.map((r) => r.id)])).toEqual([
      ['Set 1', ['first-a', 'first-b']],
      ['Set 2', ['second']],
      ['Full show', ['full']],
      ['Songs', ['song']],
    ])
  })

  it('has no groups when there are no recordings', () => {
    expect(groupGigRecordings([])).toEqual([])
  })
})
