import { describe, it, expect } from 'vitest'
import { buildPrintLayout } from './setlist-print'
import type { GigSetlistItem, SetSection } from '@/lib/types'

function item(section: SetSection, n: number, performanceNotes: string | null = null, setNumber = 1): GigSetlistItem {
  return {
    id: `${section}-${setNumber}-${n}`,
    order: n,
    section,
    setNumber,
    wasPlayed: null,
    song: { title: `${section} ${n}`, key: 'G', singer: null, performanceNotes },
  }
}

describe('buildPrintLayout', () => {
  it('carries notes for soundcheck, main and encore songs', () => {
    const layout = buildPrintLayout([
      item('SOUNDCHECK', 1, 'check notes'),
      item('MAIN', 1, 'set 1 notes'),
      item('MAIN', 1, null, 2),
      item('ENCORE', 1, 'encore notes'),
    ])
    expect(layout.soundcheck[0].notes).toBe('check notes')
    expect(layout.columns.map((c) => c.songs[0].notes)).toEqual(['set 1 notes', null])
    expect(layout.encore[0].notes).toBe('encore notes')
  })

  it('splits a long single set into two columns, keeping numbering and notes', () => {
    const layout = buildPrintLayout(Array.from({ length: 15 }, (_, i) => item('MAIN', i + 1, `notes ${i + 1}`)))
    expect(layout.columns.map((c) => c.label)).toEqual(['Set 1', 'Set 1 (cont.)'])
    expect(layout.columns.map((c) => c.songs.length)).toEqual([8, 7])
    expect(layout.columns[1].songs[0]).toEqual({ title: 'MAIN 9', key: 'G', notes: 'notes 9', displayNumber: 9 })
  })
})
