import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getBandContext } from '@/lib/band'
import { getRecordingsForSong } from '@/lib/services/recordings'
import { getSong } from '@/lib/services/songs'
import { GenreBadgeList } from '@/components/songs/genre-badge-list'
import { SongRecordings } from '@/components/songs/song-recordings'
import { SongStatusBadge } from '@/components/songs/song-status-badge'
import { buttonVariants } from '@/components/ui/button'
import { formatTimestamp } from '@/lib/recording-format'

export default async function SongPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { bandId } = await getBandContext()
  const [song, recordings] = await Promise.all([getSong(bandId, id), getRecordingsForSong(bandId, id)])

  if (!song) notFound()

  const facts = [
    { label: 'Key', value: song.key },
    { label: 'Singer', value: song.singer },
    { label: 'Duration', value: song.durationSeconds && formatTimestamp(song.durationSeconds) },
    { label: 'BPM', value: song.bpm },
    { label: 'Keyboard', value: song.keyboardRequired && 'Required' },
  ].filter((fact) => fact.value)

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <Link href="/songs" className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:underline">
        ← Songs
      </Link>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold break-words">{song.title}</h1>
          {song.artist && <p className="text-muted-foreground">{song.artist}</p>}
        </div>
        <Link href={`/songs/${song.id}/edit`} className={buttonVariants({ variant: 'outline', className: 'h-11 px-4' })}>
          Edit
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <SongStatusBadge status={song.status} />
        {song.genres.length > 0 && <GenreBadgeList genres={song.genres} />}
      </div>

      {facts.length > 0 && (
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {song.performanceNotes && (
        <section aria-labelledby="notes-heading" className="mt-6">
          <h2 id="notes-heading" className="mb-1 text-lg font-bold">Performance notes</h2>
          <p className="text-sm break-words whitespace-pre-line">{song.performanceNotes}</p>
        </section>
      )}

      <SongRecordings songId={song.id} recordings={recordings} />
    </div>
  )
}
