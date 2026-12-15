import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GigForm } from './gig-form'
import type { GigWithDetails, Musician, SetlistSummary, Venue } from '@/lib/types'

vi.mock('../../lib/db', () => ({ default: {} }))
vi.mock('@/app/gigs/actions', async () => {
  const actual = await vi.importActual<typeof import('@/app/gigs/actions')>('@/app/gigs/actions')
  return { ...actual, syncGigMusicians: vi.fn() }
})

const mockVenues: Venue[] = [
  { id: 'v-1', name: 'The Jazz Club', address: null, city: null, state: null, postalCode: null, notes: null, isActive: true, createdAt: new Date(), updatedAt: new Date() },
]

function makeSetlist(overrides: Partial<SetlistSummary> = {}): SetlistSummary {
  return {
    id: 'sl-1',
    name: 'Friday Night',
    createdAt: new Date('2026-05-01'),
    gig: null,
    _count: { items: 5 },
    ...overrides,
  }
}

function makeMusician(overrides: Partial<Musician> = {}): Musician {
  return {
    id: 'm-1',
    name: 'Richard Salit',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

function makeGig(overrides: Partial<GigWithDetails> = {}): GigWithDetails {
  return {
    id: 'gig-1',
    date: new Date('2026-05-01'),
    startTime: null,
    endTime: null,
    notes: null,
    amountContracted: null,
    amountPaid: null,
    paidAt: null,
    tips: null,
    otherRevenue: null,
    cancelledAt: null,
    cancellationFee: null,
    showOnPublicSite: true,
    venueId: 'v-1',
    setlistId: 'sl-1',
    setlistCreatorId: null,
    venue: mockVenues[0],
    setlistCreator: null,
    setlist: { id: 'sl-1', name: 'Friday Night', items: [] },
    expenses: [],
    musicians: [],
    createdAt: new Date('2026-05-01'),
    updatedAt: new Date('2026-05-01'),
    ...overrides,
  }
}

const noopAction = vi.fn().mockResolvedValue(null)

describe('GigForm — setlist picker', () => {
  it('defaults to "create new setlist" and submits createSetlist=true with no setlist dropdown', () => {
    render(<GigForm venues={mockVenues} setlists={[makeSetlist()]} action={noopAction} />)

    expect(screen.getByLabelText('Create new setlist')).toBeChecked()
    expect(screen.queryByRole('combobox', { name: 'Setlist' })).not.toBeInTheDocument()

    const form = screen.getByRole('button', { name: 'Create Gig' }).closest('form')!
    const hidden = form.querySelector('input[name="createSetlist"]') as HTMLInputElement
    expect(hidden.value).toBe('true')
  })

  it('shows the existing-setlist dropdown, with song count and source gig, after choosing "copy"', async () => {
    const user = userEvent.setup()
    const setlists = [
      makeSetlist({ id: 'sl-1', name: 'Friday Night', _count: { items: 12 }, gig: null }),
      makeSetlist({
        id: 'sl-2',
        name: 'Greatest Hits',
        _count: { items: 8 },
        gig: { id: 'g-1', date: new Date('2026-05-01T12:00:00'), venue: { name: 'The Jazz Club' } },
      }),
    ]
    render(<GigForm venues={mockVenues} setlists={setlists} action={noopAction} />)

    fireEvent.click(screen.getByLabelText('Copy an existing setlist'))
    await user.click(screen.getByRole('combobox', { name: 'Setlist' }))

    expect(await screen.findByRole('option', { name: 'Friday Night — 12 songs' })).toBeInTheDocument()
    expect(
      await screen.findByRole('option', { name: 'Greatest Hits — 8 songs · The Jazz Club, May 1, 2026' })
    ).toBeInTheDocument()
  })

  it('pre-selects copy mode and the given setlist when defaultSetlistId is provided', () => {
    const setlists = [makeSetlist({ id: 'sl-1' }), makeSetlist({ id: 'sl-2', name: 'Other Setlist' })]
    render(
      <GigForm venues={mockVenues} setlists={setlists} action={noopAction} defaultSetlistId="sl-2" />
    )

    expect(screen.getByLabelText('Copy an existing setlist')).toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Setlist' })).toHaveTextContent('Other Setlist — 5 songs')
  })

  it('switching back to "create new" hides the dropdown and reverts to createSetlist=true', () => {
    render(<GigForm venues={mockVenues} setlists={[makeSetlist()]} action={noopAction} />)

    fireEvent.click(screen.getByLabelText('Copy an existing setlist'))
    expect(screen.getByRole('combobox', { name: 'Setlist' })).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Create new setlist'))
    expect(screen.queryByRole('combobox', { name: 'Setlist' })).not.toBeInTheDocument()
    const form = screen.getByRole('button', { name: 'Create Gig' }).closest('form')!
    expect((form.querySelector('input[name="createSetlist"]') as HTMLInputElement).value).toBe('true')
  })

  it('skips the mode picker and always creates a new setlist when none exist yet', () => {
    render(<GigForm venues={mockVenues} setlists={[]} action={noopAction} />)

    expect(screen.queryByLabelText('Create new setlist')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Copy an existing setlist')).not.toBeInTheDocument()
    expect(screen.getByText('A new setlist will be created for this gig.')).toBeInTheDocument()
    const form = screen.getByRole('button', { name: 'Create Gig' }).closest('form')!
    expect((form.querySelector('input[name="createSetlist"]') as HTMLInputElement).value).toBe('true')
  })

  it('omits the setlist picker entirely when editing an existing gig', () => {
    const gig: GigWithDetails = {
      id: 'gig-1',
      date: new Date('2026-05-01'),
      startTime: null,
      endTime: null,
      notes: null,
      amountContracted: null,
      amountPaid: null,
      paidAt: null,
      tips: null,
      otherRevenue: null,
      cancelledAt: null,
      cancellationFee: null,
      showOnPublicSite: true,
      venueId: 'v-1',
      setlistId: 'sl-1',
      setlistCreatorId: null,
      venue: mockVenues[0],
      setlistCreator: null,
      setlist: { id: 'sl-1', name: 'Friday Night', items: [] },
      expenses: [],
      musicians: [],
      createdAt: new Date('2026-05-01'),
      updatedAt: new Date('2026-05-01'),
    }
    render(<GigForm venues={mockVenues} setlists={[makeSetlist()]} gig={gig} action={noopAction} />)

    expect(screen.queryByText('Setlist')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Create new setlist')).not.toBeInTheDocument()
  })
})

describe('GigForm — financials fields', () => {
  it('renders Paid by venue, Paid on, Tips, and Other revenue as empty editable fields when creating a new gig', () => {
    render(<GigForm venues={mockVenues} setlists={[]} action={noopAction} />)

    const form = screen.getByRole('button', { name: 'Create Gig' }).closest('form')!
    expect((form.querySelector('input[name="amountPaid"]') as HTMLInputElement).value).toBe('')
    expect((form.querySelector('input[name="paidAt"]') as HTMLInputElement).value).toBe('')
    expect((form.querySelector('input[name="tips"]') as HTMLInputElement).value).toBe('')
    expect((form.querySelector('input[name="otherRevenue"]') as HTMLInputElement).value).toBe('')
  })

  it("pre-fills financials fields with the gig's existing values when editing", () => {
    const gig: GigWithDetails = {
      id: 'gig-1',
      date: new Date('2026-05-01'),
      startTime: null,
      endTime: null,
      notes: null,
      amountContracted: '500',
      amountPaid: '250',
      paidAt: new Date('2026-08-16T12:00:00'),
      tips: '40',
      otherRevenue: '15',
      cancelledAt: null,
      cancellationFee: null,
      showOnPublicSite: true,
      venueId: 'v-1',
      setlistId: 'sl-1',
      setlistCreatorId: null,
      venue: mockVenues[0],
      setlistCreator: null,
      setlist: { id: 'sl-1', name: 'Friday Night', items: [] },
      expenses: [],
      musicians: [],
      createdAt: new Date('2026-05-01'),
      updatedAt: new Date('2026-05-01'),
    }
    render(<GigForm venues={mockVenues} setlists={[]} gig={gig} action={noopAction} />)

    const form = screen.getByRole('button', { name: 'Save Changes' }).closest('form')!
    expect((form.querySelector('input[name="amountPaid"]') as HTMLInputElement).value).toBe('250')
    expect((form.querySelector('input[name="paidAt"]') as HTMLInputElement).value).toBe('2026-08-16')
    expect((form.querySelector('input[name="tips"]') as HTMLInputElement).value).toBe('40')
    expect((form.querySelector('input[name="otherRevenue"]') as HTMLInputElement).value).toBe('15')
  })

  it('leaves Paid on blank when the gig has no recorded payment date', () => {
    const gig: GigWithDetails = {
      id: 'gig-1',
      date: new Date('2026-05-01'),
      startTime: null,
      endTime: null,
      notes: null,
      amountContracted: null,
      amountPaid: null,
      paidAt: null,
      tips: null,
      otherRevenue: null,
      cancelledAt: null,
      cancellationFee: null,
      showOnPublicSite: true,
      venueId: 'v-1',
      setlistId: 'sl-1',
      setlistCreatorId: null,
      venue: mockVenues[0],
      setlistCreator: null,
      setlist: { id: 'sl-1', name: 'Friday Night', items: [] },
      expenses: [],
      musicians: [],
      createdAt: new Date('2026-05-01'),
      updatedAt: new Date('2026-05-01'),
    }
    render(<GigForm venues={mockVenues} setlists={[]} gig={gig} action={noopAction} />)

    const form = screen.getByRole('button', { name: 'Save Changes' }).closest('form')!
    expect((form.querySelector('input[name="paidAt"]') as HTMLInputElement).value).toBe('')
  })
})

describe('GigForm — musicians (New Gig)', () => {
  const roster = [
    makeMusician({ id: 'm-1', name: 'Richard Salit' }),
    makeMusician({ id: 'm-2', name: 'Jeff Zbar' }),
    makeMusician({ id: 'm-3', name: 'Scott Tunis' }),
    makeMusician({ id: 'm-4', name: 'Andrew Guerrero' }),
    makeMusician({ id: 'm-5', name: 'Guest Player' }),
  ]

  it('pre-checks the 4 canonical default musicians and leaves others unchecked', () => {
    render(<GigForm venues={mockVenues} setlists={[]} musicians={roster} action={noopAction} />)

    expect(screen.getByLabelText('Richard Salit')).toBeChecked()
    expect(screen.getByLabelText('Jeff Zbar')).toBeChecked()
    expect(screen.getByLabelText('Scott Tunis')).toBeChecked()
    expect(screen.getByLabelText('Andrew Guerrero')).toBeChecked()
    expect(screen.getByLabelText('Guest Player')).not.toBeChecked()
  })

  it('submits checked musicianIds as part of the single Create Gig form', () => {
    render(<GigForm venues={mockVenues} setlists={[]} musicians={roster} action={noopAction} />)

    const form = screen.getByRole('button', { name: 'Create Gig' }).closest('form')!
    const checked = Array.from(
      form.querySelectorAll<HTMLInputElement>('input[name="musicianIds"]:checked')
    ).map((el) => el.value)
    expect(checked).toEqual(['m-1', 'm-2', 'm-3', 'm-4'])
  })

  it('does not render a separate Update Musicians form when creating a new gig', () => {
    render(<GigForm venues={mockVenues} setlists={[]} musicians={roster} action={noopAction} />)

    expect(screen.queryByRole('button', { name: 'Update Musicians' })).not.toBeInTheDocument()
  })
})

describe('GigForm — musicians (Edit Gig)', () => {
  const roster = [
    makeMusician({ id: 'm-1', name: 'Richard Salit' }),
    makeMusician({ id: 'm-2', name: 'Jeff Zbar' }),
  ]

  it('pre-checks the musicians currently on the gig, independent of the default-4 list', () => {
    const gig = makeGig({
      musicians: [
        {
          id: 'gm-1',
          musicianId: 'm-2',
          musician: { id: 'm-2', name: 'Jeff Zbar' },
          amountPaid: null,
          paidAt: null,
          gigId: 'gig-1',
          isActive: true,
          createdAt: new Date(),
        },
      ],
    })
    render(<GigForm venues={mockVenues} musicians={roster} gig={gig} action={noopAction} />)

    expect(screen.getByLabelText('Richard Salit')).not.toBeChecked()
    expect(screen.getByLabelText('Jeff Zbar')).toBeChecked()
  })

  it('renders Update Musicians as its own form, separate from Save Changes', () => {
    const gig = makeGig()
    render(<GigForm venues={mockVenues} musicians={roster} gig={gig} action={noopAction} />)

    const saveForm = screen.getByRole('button', { name: 'Save Changes' }).closest('form')!
    const musiciansForm = screen.getByRole('button', { name: 'Update Musicians' }).closest('form')!
    expect(saveForm).not.toBe(musiciansForm)
    expect(musiciansForm.querySelector('input[name="gigId"]')).toHaveValue(gig.id)
  })

  it('unchecking a musician with recorded payment shows a confirm naming them and the amount/date, and reverts if cancelled', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const gig = makeGig({
      musicians: [
        {
          id: 'gm-1',
          musicianId: 'm-1',
          musician: { id: 'm-1', name: 'Richard Salit' },
          amountPaid: '150',
          paidAt: new Date('2026-08-03T12:00:00'),
          gigId: 'gig-1',
          isActive: true,
          createdAt: new Date(),
        },
      ],
    })
    render(<GigForm venues={mockVenues} musicians={roster} gig={gig} action={noopAction} />)

    const checkbox = screen.getByLabelText('Richard Salit')
    fireEvent.click(checkbox)

    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining('Richard Salit'))
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining('$150.00'))
    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining('Aug 3'))
    expect(checkbox).toBeChecked()
    confirmSpy.mockRestore()
  })

  it('unchecking a musician with no recorded payment does not prompt for confirmation', () => {
    const confirmSpy = vi.spyOn(window, 'confirm')
    const gig = makeGig({
      musicians: [
        {
          id: 'gm-1',
          musicianId: 'm-1',
          musician: { id: 'm-1', name: 'Richard Salit' },
          amountPaid: null,
          paidAt: null,
          gigId: 'gig-1',
          isActive: true,
          createdAt: new Date(),
        },
      ],
    })
    render(<GigForm venues={mockVenues} musicians={roster} gig={gig} action={noopAction} />)

    fireEvent.click(screen.getByLabelText('Richard Salit'))

    expect(confirmSpy).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Richard Salit')).not.toBeChecked()
    confirmSpy.mockRestore()
  })
})

describe('GigForm — setlist creator', () => {
  const roster = [
    makeMusician({ id: 'm-1', name: 'Andrew Guerrero' }),
    makeMusician({ id: 'm-2', name: 'Jeff Zbar' }),
  ]

  function creatorInput() {
    return document.querySelector('input[name="setlistCreatorId"]') as HTMLInputElement
  }

  it('defaults to None on a new gig and submits a blank creator', () => {
    render(<GigForm venues={mockVenues} setlists={[]} musicians={roster} action={noopAction} />)

    expect(screen.getByRole('combobox', { name: 'Setlist created by' })).toHaveTextContent('None')
    expect(creatorInput().value).toBe('')
  })

  it('offers None followed by the active roster', async () => {
    const user = userEvent.setup()
    render(<GigForm venues={mockVenues} setlists={[]} musicians={roster} action={noopAction} />)

    await user.click(screen.getByRole('combobox', { name: 'Setlist created by' }))

    expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual([
      'None',
      'Andrew Guerrero',
      'Jeff Zbar',
    ])
  })

  it("pre-selects the gig's current setlist creator when editing", () => {
    const gig = makeGig({ setlistCreatorId: 'm-2', setlistCreator: roster[1] })
    render(<GigForm venues={mockVenues} musicians={roster} gig={gig} action={noopAction} />)

    expect(screen.getByRole('combobox', { name: 'Setlist created by' })).toHaveTextContent('Jeff Zbar')
    expect(creatorInput().value).toBe('m-2')
  })

  it('keeps a since-deactivated creator selectable so saving the gig does not drop them', async () => {
    const user = userEvent.setup()
    const former = makeMusician({ id: 'm-9', name: 'Former Member', isActive: false })
    const gig = makeGig({ setlistCreatorId: 'm-9', setlistCreator: former })
    render(<GigForm venues={mockVenues} musicians={roster} gig={gig} action={noopAction} />)

    expect(screen.getByRole('combobox', { name: 'Setlist created by' })).toHaveTextContent('Former Member')
    expect(creatorInput().value).toBe('m-9')

    await user.click(screen.getByRole('combobox', { name: 'Setlist created by' }))
    expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual([
      'None',
      'Andrew Guerrero',
      'Former Member',
      'Jeff Zbar',
    ])
  })
})

describe('GigForm — cancellation', () => {
  it('starts un-cancelled with the date and fee fields hidden', () => {
    render(<GigForm venues={mockVenues} action={noopAction} />)

    expect(screen.getByLabelText('Cancelled')).not.toBeChecked()
    expect(screen.getByLabelText('Cancelled on').closest('.hidden')).not.toBeNull()
  })

  it('reveals the cancellation date and fee when toggled on', () => {
    render(<GigForm venues={mockVenues} action={noopAction} />)

    fireEvent.click(screen.getByLabelText('Cancelled'))

    expect(screen.getByLabelText('Cancelled on').closest('.hidden')).toBeNull()
  })

  it('pre-fills a cancelled gig from its saved date and fee', () => {
    const gig = makeGig({ cancelledAt: new Date('2026-10-16T12:00:00Z'), cancellationFee: '150.00' })
    render(<GigForm venues={mockVenues} gig={gig} action={noopAction} />)

    expect(screen.getByLabelText('Cancelled')).toBeChecked()
    expect(screen.getByLabelText('Cancelled on')).toHaveValue('2026-10-16')
    expect(screen.getByLabelText('Cancellation fee ($)')).toHaveValue(150)
  })
})

describe('GigForm — website visibility', () => {
  const checkbox = () => screen.getByRole('checkbox', { name: "Show the venue on the band's website" })

  it('is on for a new gig', () => {
    render(<GigForm venues={mockVenues} action={noopAction} />)
    expect(checkbox()).toBeChecked()
  })

  it("starts from the gig's own setting when editing", () => {
    render(<GigForm venues={mockVenues} gig={makeGig({ showOnPublicSite: false })} action={noopAction} />)
    expect(checkbox()).not.toBeChecked()
  })
})
