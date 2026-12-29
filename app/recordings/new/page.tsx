import Link from 'next/link'
import { getBandContext } from '@/lib/band'
import { getGigs } from '@/lib/services/gigs'
import { getSongs } from '@/lib/services/songs'
import { RecordingForm } from '@/components/recordings/recording-form'
import { createRecording } from '../actions'

export default async function NewRecordingPage({ searchParams }: { searchParams: Promise<{ gigId?: string }> }) {
  const { gigId } = await searchParams
  const { bandId } = await getBandContext()
  const [gigs, songs] = await Promise.all([getGigs(bandId), getSongs(bandId)])
  const gig = gigs.find((g) => g.id === gigId)
  const back = gig ? { href: `/gigs/${gig.id}`, label: gig.venue.name } : { href: '/recordings', label: 'Recordings' }

  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <div className="mb-6">
        <Link href={back.href} className="text-sm text-muted-foreground hover:underline">
          ← {back.label}
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Add Recording</h1>
      </div>
      <RecordingForm
        gigs={gigs.map(({ id, date, venue }) => ({ id, date, venue: { name: venue.name } }))}
        songs={songs.map(({ id, title }) => ({ id, title }))}
        fromGig={gig && { id: gig.id, date: gig.date }}
        action={createRecording}
      />
    </div>
  )
}
