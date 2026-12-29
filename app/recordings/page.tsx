import Link from 'next/link'
import { getBandContext } from '@/lib/band'
import { getRecordings } from '@/lib/services/recordings'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { DeleteConfirmButton } from '@/components/ui/delete-confirm-button'
import { RECORDING_KIND_LABELS } from '@/lib/types'
import type { Recording } from '@/lib/types'
import { deleteRecording } from './actions'

const OPEN_LABELS = { GOOGLE_DRIVE: 'Open in Drive', YOUTUBE: 'Open in YouTube', OTHER: 'Open link' }

function describe(r: Recording): string {
  // recordedOn is a calendar date stored as UTC midnight; any other zone could show the day before.
  const date = r.recordedOn?.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })
  const covers = r.coverage === 'SET' ? `Set ${r.setNumber}` : r.coverage === 'FULL' ? `Full ${r.kind === 'SHOW' ? 'show' : 'session'}` : null
  return [date ?? 'No date', RECORDING_KIND_LABELS[r.kind], r.gig?.venue.name, covers].filter(Boolean).join(' · ')
}

export default async function RecordingsPage() {
  const { bandId } = await getBandContext()
  const recordings = await getRecordings(bandId)

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Recordings</h1>
        <Link href="/recordings/new" className={buttonVariants({ className: 'h-11 px-4' })}>
          + Add Recording
        </Link>
      </div>

      {recordings.length === 0 ? (
        <p className="text-muted-foreground">No recordings yet. Add a link to your first one!</p>
      ) : (
        <ul className="space-y-3">
          {recordings.map((r) => (
            <li key={r.id} className="rounded-lg border p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="min-w-0 font-medium break-words">{r.title}</p>
                {r.showOnPublicSite && <Badge variant="secondary">Website</Badge>}
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">{describe(r)}</p>
              {r.segments.length > 0 && <p className="mt-1 text-sm">{r.segments.map((s) => s.title).join(', ')}</p>}
              {r.notes && <p className="mt-1 text-sm text-muted-foreground">{r.notes}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: 'outline', className: 'h-11 px-3' })}
                >
                  {OPEN_LABELS[r.source]}
                </a>
                <Link href={`/recordings/${r.id}/edit`} className={buttonVariants({ variant: 'ghost', className: 'h-11 px-3' })}>
                  Edit
                </Link>
                <DeleteConfirmButton
                  action={deleteRecording.bind(null, r.id)}
                  description={`Remove "${r.title}" from your recordings? The file itself won't be deleted.`}
                  className="h-11 px-3"
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
