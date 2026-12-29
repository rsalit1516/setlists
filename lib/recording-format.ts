import type { Recording } from '@/lib/types'

// recordedOn is a calendar date stored as UTC midnight; any other zone could show the day before.
export function formatRecordedOn({ recordedOn }: Pick<Recording, 'recordedOn'>): string {
  return recordedOn?.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }) ?? 'No date'
}

// Null for individual songs: the title already says what those are.
export function describeCoverage({ coverage, setNumber, kind }: Pick<Recording, 'coverage' | 'setNumber' | 'kind'>): string | null {
  if (coverage === 'SET') return `Set ${setNumber}`
  if (coverage === 'FULL') return `Full ${kind === 'SHOW' ? 'show' : 'session'}`
  return null
}

export function formatTimestamp(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`
}
