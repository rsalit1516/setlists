import { Fragment, type ReactNode } from 'react'
import Link from 'next/link'
import { RecordingPlayer } from '@/components/recordings/recording-player'
import { describeCoverage, formatRecordedOn, formatTimestamp } from '@/lib/recording-format'
import { RECORDING_KIND_LABELS } from '@/lib/types'
import type { Recording } from '@/lib/types'

// A medley can return to a song, so one recording may hold it more than once.
function startTimes(recording: Recording, songId: string): number[] {
  return recording.segments.flatMap((s) => (s.songId === songId && s.startSeconds !== null ? [s.startSeconds] : []))
}

export function SongRecordings({ songId, recordings }: { songId: string; recordings: Recording[] }) {
  return (
    <section aria-labelledby="recordings-heading" className="mt-8">
      <h2 id="recordings-heading" className="mb-3 text-lg font-bold">Recordings</h2>

      {recordings.length === 0 ? (
        <p className="text-sm text-muted-foreground">No recordings of this song yet.</p>
      ) : (
        <ul className="space-y-3">
          {recordings.map((r) => {
            const starts = startTimes(r, songId)
            const details: ReactNode[] = [
              RECORDING_KIND_LABELS[r.kind],
              r.gig && (
                <Link href={`/gigs/${r.gig.id}`} className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-foreground">
                  {r.gig.venue.name}
                </Link>
              ),
              describeCoverage(r),
            ].filter(Boolean)
            return (
              <li key={r.id} className="rounded-lg border bg-card p-4">
                <p className="font-medium">{formatRecordedOn(r)}</p>
                <p className="text-sm text-muted-foreground">
                  {details.map((detail, i) => (
                    <Fragment key={i}>
                      {i > 0 && ' · '}
                      {detail}
                    </Fragment>
                  ))}
                </p>
                <p className="mt-1 text-sm break-words">{r.title}</p>
                {starts.length > 0 && <p className="mt-1 text-sm">Starts at {starts.map(formatTimestamp).join(' and ')}</p>}
                {r.notes && <p className="mt-1 text-sm text-muted-foreground">{r.notes}</p>}
                <div className="mt-3">
                  <RecordingPlayer recording={r} startSeconds={starts[0]} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
