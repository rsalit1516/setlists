import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getBandContext } from '@/lib/band'
import { getGigs } from '@/lib/services/gigs'
import { getRecording } from '@/lib/services/recordings'
import { getSongs } from '@/lib/services/songs'
import { RecordingForm } from '@/components/recordings/recording-form'
import { updateRecording } from '../../actions'

export default async function EditRecordingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { bandId } = await getBandContext()
  const [recording, gigs, songs] = await Promise.all([getRecording(bandId, id), getGigs(bandId), getSongs(bandId)])

  if (!recording) notFound()

  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <div className="mb-6">
        <Link href="/recordings" className="text-sm text-muted-foreground hover:underline">
          ← Recordings
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Edit Recording</h1>
      </div>
      <RecordingForm
        recording={recording}
        gigs={gigs.map(({ id, date, venue }) => ({ id, date, venue: { name: venue.name } }))}
        songs={songs.map(({ id, title }) => ({ id, title }))}
        action={updateRecording}
      />
    </div>
  )
}
