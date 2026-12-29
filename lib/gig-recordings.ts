import type { Recording } from '@/lib/types'

export type RecordingGroup = { label: string; recordings: Recording[] }

// Sets in order, then whole-show recordings, then individual songs. Empty groups are left out.
export function groupGigRecordings(recordings: Recording[]): RecordingGroup[] {
  const setNumbers = [...new Set(recordings.filter((r) => r.coverage === 'SET').map((r) => r.setNumber ?? 1))].sort((a, b) => a - b)
  return [
    ...setNumbers.map((n) => ({
      label: `Set ${n}`,
      recordings: recordings.filter((r) => r.coverage === 'SET' && (r.setNumber ?? 1) === n),
    })),
    { label: 'Full show', recordings: recordings.filter((r) => r.coverage === 'FULL') },
    { label: 'Songs', recordings: recordings.filter((r) => r.coverage === 'SONGS') },
  ].filter((group) => group.recordings.length > 0)
}
