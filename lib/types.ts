export type SongStatus = 'READY' | 'IN_PROGRESS' | 'WISH' | 'SHELVED'
export type LyricsSource = 'MANUAL' | 'IMPORTED'
export type SetSection ='SOUNDCHECK' | 'MAIN' | 'ENCORE'

export type MemberRole = 'ADMIN' | 'MEMBER' | 'VIEWER'

export const SONG_STATUS_LABELS: Record<SongStatus, string> = {
  READY: 'Ready',
  IN_PROGRESS: 'In Progress',
  WISH: 'Wish',
  SHELVED: 'Shelved',
}

export type Venue = {
  id: string
  name: string
  address: string | null
  city: string | null
  state: string | null
  postalCode: string | null
  notes: string | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export type Musician = {
  id: string
  name: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export type Genre = {
  id: string
  name: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export type GenreWithSongCount = Genre & { songCount: number }

export type SetlistItem = {
  id: string
  order: number
  section: SetSection
  setNumber: number
  wasPlayed: boolean | null
  isUnplanned: boolean
  isActive: boolean
  songId: string
  setlistId: string
  song: Song
}

export type SetlistSummary = {
  id: string
  name: string
  createdAt: Date
  gig: { id: string; date: Date; venue: { name: string } } | null
  _count: { items: number }
}

export type SetlistWithItems = {
  id: string
  name: string
  createdAt: Date
  updatedAt: Date
  items: SetlistItem[]
  gig: { id: string; date: Date; cancelledAt: Date | null; venue: Venue } | null
}

export type Song = {
  id: string
  title: string
  artist: string | null
  key: string | null
  singer: string | null
  status: SongStatus
  keyboardRequired: boolean
  performanceNotes: string | null
  durationSeconds: number | null
  bpm: number | null
  lyricsUrl: string | null
  chartsUrl: string | null
  lyrics: string | null
  lyricsSource: LyricsSource | null
  lyricsSourceUrl: string | null
  lyricsImportedAt: Date | null
  lyricsUpdatedAt: Date | null
  chartFileUrl: string | null
  chartFileType: string | null
  chartFileName: string | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  ownerBandId: string | null
  genres: Genre[]
}

export type Expense = {
  id: string
  description: string
  amount: string
  gigId: string
  isActive: boolean
  createdAt: Date
}

export type GigMusician = {
  id: string
  musicianId: string
  musician: { id: string; name: string }
  amountPaid: string | null
  paidAt: Date | null
  gigId: string
  isActive: boolean
  createdAt: Date
}

export type GigSummary = {
  id: string
  date: Date
  notes: string | null
  amountContracted: string | null
  amountPaid: string | null
  paidAt: Date | null
  tips: string | null
  otherRevenue: string | null
  cancelledAt: Date | null
  cancellationFee: string | null
  venue: { name: string }
  setlist: { name: string }
  setlistCreator: { name: string } | null
  _count: { musicians: number }
}

// What anyone on the internet can read (GET /api/public/bands/[slug]/gigs). Adding a field here
// publishes it: never money, musicians, notes or setlists.
export type PublicGig = {
  date: string
  startTime: string | null
  endTime: string | null
  venue: {
    name: string
    streetAddress: string | null
    city: string | null
    state: string | null
    postalCode: string | null
  }
}

export type GigMonthGroup = {
  key: string
  label: string
  gigs: GigSummary[]
  defaultExpanded: boolean
}

// Month and Quarter are placeholders for now — #47 establishes the toggle
// shell and URL/cookie state mechanism that sub-issues plug real views into.
export type GigsView = 'compact' | 'month' | 'quarter'

export type GigSetlistItem = {
  id: string
  order: number
  section: SetSection
  setNumber: number
  wasPlayed: boolean | null
  song: { title: string; key: string | null; singer: string | null; performanceNotes: string | null }
}

export type PerformanceSong = {
  id: string
  order: number
  section: SetSection
  setNumber: number
  song: {
    title: string
    key: string | null
    bpm: number | null
    lyrics: string | null
    lyricsSource?: LyricsSource | null
    chartFileUrl: string | null
    chartFileType: string | null
    performanceNotes: string | null
  }
}

export type GigPerformanceData = {
  id: string
  date: Date
  venue: { name: string }
  items: PerformanceSong[]
}

export type GigWithDetails = {
  id: string
  date: Date
  startTime: string | null
  endTime: string | null
  notes: string | null
  amountContracted: string | null
  amountPaid: string | null
  paidAt: Date | null
  tips: string | null
  otherRevenue: string | null
  cancelledAt: Date | null
  cancellationFee: string | null
  showOnPublicSite: boolean
  venueId: string
  setlistId: string
  setlistCreatorId: string | null
  venue: Venue
  setlist: { id: string; name: string; items: GigSetlistItem[] }
  setlistCreator: Musician | null
  expenses: Expense[]
  musicians: GigMusician[]
  createdAt: Date
  updatedAt: Date
}

// Computed sums (totalExpenses, totalMusicianPayouts, net) are numbers, not
// Decimal strings — they're aggregates, not raw entity fields, matching the
// calculateTotalExpenses/calculateGigNet convention in lib/services/gigs.ts.
export type FinanceGigRow = {
  id: string
  date: Date
  venueName: string
  amountContracted: string | null
  expectedAmount: string | null
  amountPaid: string | null
  tips: string | null
  otherRevenue: string | null
  totalExpenses: number
  totalMusicianPayouts: number
  net: number
}

export type FinanceYearSummary = {
  year: number
  gigCount: number
  totalExpected: number
  totalPaidByVenue: number
  totalTips: number
  totalOtherRevenue: number
  totalExpenses: number
  totalMusicianPayouts: number
  net: number
}

export type FinanceReport = {
  currentYear: number
  currentYearGigs: FinanceGigRow[]
  currentYearTotals: FinanceYearSummary
  pastYears: FinanceYearSummary[]
}

export type MostPlayedSong = {
  songId: string
  title: string
  artist: string | null
  playCount: number
}

export type ReadySongNeverPlayed = {
  songId: string
  title: string
  artist: string | null
  key: string | null
}

export type StaleReadySong = {
  songId: string
  title: string
  artist: string | null
  key: string | null
  gigsSinceLastPlayed: number | null
}

export type StaleInProgressSong = {
  songId: string
  title: string
  artist: string | null
  daysSinceUpdate: number
}

export type UnpaidGig = {
  id: string
  date: Date
  venueName: string
  expectedAmount: string
  isCancelled: boolean
  amountPaid: string | null
  outstandingBalance: number
  paidStatus: 'unpaid' | 'partial'
}

export type ScheduleGapSide =
  | { type: 'today' }
  | { type: 'gig'; gigId: string; venueName: string; date: Date }
  | { type: 'open' }

export type ScheduleGap = {
  from: ScheduleGapSide
  to: ScheduleGapSide
  days: number
}

export type RecordingSource = 'GOOGLE_DRIVE' | 'YOUTUBE' | 'OTHER'
export type RecordingKind = 'REHEARSAL' | 'SHOW' | 'STUDIO'
export type RecordingCoverage = 'FULL' | 'SET' | 'SONGS'

export const RECORDING_OPEN_LABELS: Record<RecordingSource, string> = {
  GOOGLE_DRIVE: 'Open in Drive',
  YOUTUBE: 'Open in YouTube',
  OTHER: 'Open link',
}

export const RECORDING_KIND_LABELS: Record<RecordingKind, string> = {
  REHEARSAL: 'Rehearsal',
  SHOW: 'Show',
  STUDIO: 'Studio',
}

// songId is the BandSong id, like every song id the UI sees.
export type RecordingSegment = {
  id: string
  order: number
  startSeconds: number | null
  songId: string
  title: string
}

export type Recording = {
  id: string
  title: string
  url: string
  source: RecordingSource
  externalId: string | null
  kind: RecordingKind
  coverage: RecordingCoverage
  setNumber: number | null
  recordedOn: Date | null
  notes: string | null
  showOnPublicSite: boolean
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  gigId: string | null
  gig: { id: string; date: Date; venue: { name: string } } | null
  segments: RecordingSegment[]
}
