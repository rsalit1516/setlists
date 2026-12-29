import Link from 'next/link'
import { RecordingPlayer } from '@/components/recordings/recording-player'
import { buttonVariants } from '@/components/ui/button'
import { groupGigRecordings } from '@/lib/gig-recordings'
import type { Recording } from '@/lib/types'

export function GigRecordings({ gigId, recordings }: { gigId: string; recordings: Recording[] }) {
  return (
    <section aria-labelledby="recordings-heading" className="mt-10 print:hidden">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="recordings-heading" className="text-lg font-bold">Recordings</h2>
        <Link href={`/recordings/new?gigId=${gigId}`} className={buttonVariants({ variant: 'outline', className: 'h-11 px-3' })}>
          + Add Recording
        </Link>
      </div>

      {recordings.length === 0 ? (
        <p className="text-sm text-muted-foreground">No recordings of this gig yet.</p>
      ) : (
        <div className="space-y-5">
          {groupGigRecordings(recordings).map((group) => (
            <div key={group.label}>
              <h3 className="mb-2 text-[11.5px] font-bold tracking-[.06em] text-muted-foreground uppercase">{group.label}</h3>
              <ul className="space-y-3">
                {group.recordings.map((r) => (
                  <li key={r.id} className="rounded-lg border bg-card p-4">
                    <p className="font-medium break-words">{r.title}</p>
                    {r.segments.length > 0 && (
                      <p className="mt-0.5 text-sm text-muted-foreground">{r.segments.map((s) => s.title).join(', ')}</p>
                    )}
                    {r.notes && <p className="mt-0.5 text-sm text-muted-foreground">{r.notes}</p>}
                    <div className="mt-3">
                      <RecordingPlayer recording={r} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
