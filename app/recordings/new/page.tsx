import Link from 'next/link'
import { getBandContext } from '@/lib/band'
import { getGigs } from '@/lib/services/gigs'
import { getSongs } from '@/lib/services/songs'
import { RecordingForm } from '@/components/recordings/recording-form'
import { createRecording } from '../actions'

export default async function NewRecordingPage() {
  const { bandId } = await getBandContext()
  const [gigs, songs] = await Promise.all([getGigs(bandId), getSongs(bandId)])

  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <div className="mb-6">
        <Link href="/recordings" className="text-sm text-muted-foreground hover:underline">
          ← Recordings
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Add Recording</h1>
      </div>
      <RecordingForm
        gigs={gigs.map(({ id, date, venue }) => ({ id, date, venue: { name: venue.name } }))}
        songs={songs.map(({ id, title }) => ({ id, title }))}
        action={createRecording}
      />
    </div>
  )
}
