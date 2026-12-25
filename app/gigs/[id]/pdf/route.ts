import { renderToBuffer } from '@react-pdf/renderer'
import { getBandContext } from '@/lib/band'
import { getGig } from '@/lib/services/gigs'
import { buildPrintLayout } from '@/lib/setlist-print'
import { GigSetlistPdf } from '@/lib/pdf/gig-setlist-pdf'

export const runtime = 'nodejs'

function formatDate(d: Date) {
  return new Date(d).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  })
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const { bandId } = await getBandContext()
  const gig = await getGig(bandId, id)
  if (!gig) {
    return new Response('Not found', { status: 404 })
  }

  const showNotes = new URL(request.url).searchParams.get('notes') === '1'
  const layout = buildPrintLayout(gig.setlist.items)
  const buffer = await renderToBuffer(
    GigSetlistPdf({
      venueName: gig.venue.name,
      date: formatDate(gig.date),
      layout,
      showNotes,
    }),
  )

  const fileSafeVenue = gig.venue.name.replace(/[^a-z0-9]+/gi, '-')
  const fileSafeDate = new Date(gig.date).toISOString().slice(0, 10)

  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileSafeVenue}-${fileSafeDate}-setlist${showNotes ? '-with-notes' : ''}.pdf"`,
    },
  })
}
