import { getPublicGigs } from '@/lib/services/public-gigs'

// Public and unauthenticated by design: sign-in (#140) must leave /api/public open.
// See docs/public-gig-feed.md.
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const gigs = await getPublicGigs(slug)
  if (!gigs) return Response.json({ error: 'Not found' }, { status: 404 })

  return Response.json(
    { gigs },
    { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=300' } }
  )
}
