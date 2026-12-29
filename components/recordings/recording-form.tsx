'use client'

import { startTransition, useActionState, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RecordingSongPicker } from '@/components/recordings/recording-song-picker'
import { toDateInputValue } from '@/lib/dates'
import { RECORDING_KIND_LABELS } from '@/lib/types'
import type { RecordingActionState } from '@/app/recordings/actions'
import type { Recording, RecordingCoverage, RecordingKind } from '@/lib/types'

type GigOption = { id: string; date: Date; venue: { name: string } }

const COVERAGE_LABELS: Record<RecordingCoverage, string> = {
  FULL: 'Full show or session',
  SET: 'One set',
  SONGS: 'Individual songs',
}

function formatGig(gig: GigOption) {
  const date = new Date(gig.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return `${date} · ${gig.venue.name}`
}

function RadioGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string
  name: string
  options: Record<T, string>
  value: T
  onChange: (value: T) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-x-4">
        {(Object.keys(options) as T[]).map((option) => (
          <label key={option} className="flex min-h-11 items-center gap-2 text-sm">
            <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} className="size-4" />
            {options[option]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function RecordingForm({
  gigs,
  songs,
  recording,
  fromGig,
  action,
}: {
  gigs: GigOption[]
  songs: { id: string; title: string }[]
  recording?: Recording
  // Set when adding from a gig's page: fills in the gig and date, and returns there afterwards.
  fromGig?: { id: string; date: Date }
  action: (state: RecordingActionState, formData: FormData) => Promise<RecordingActionState>
}) {
  const [state, formAction, pending] = useActionState(action, null)
  const [kind, setKind] = useState<RecordingKind>(recording?.kind ?? (fromGig ? 'SHOW' : 'REHEARSAL'))
  const [coverage, setCoverage] = useState<RecordingCoverage>(recording?.coverage ?? 'SONGS')

  // A deleted gig drops out of `gigs` but must stay selected, or saving would silently unlink it.
  const gigOptions = recording?.gig && !gigs.some((g) => g.id === recording.gigId) ? [recording.gig, ...gigs] : gigs

  // Not <form action>: React resets the fields after an action, which would wipe everything typed
  // whenever the server answers with an error such as a duplicate link.
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    startTransition(() => formAction(formData))
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {recording && <input type="hidden" name="id" value={recording.id} />}
      {fromGig && <input type="hidden" name="returnToGig" value="1" />}

      <div>
        <label htmlFor="url" className="mb-1 block text-sm font-medium">Google Drive or YouTube link</label>
        <Input id="url" type="url" name="url" required placeholder="https://…" className="h-11" defaultValue={recording?.url} />
      </div>

      <div>
        <label htmlFor="title" className="mb-1 block text-sm font-medium">Title</label>
        <Input id="title" name="title" required className="h-11" defaultValue={recording?.title} />
      </div>

      <div>
        <label htmlFor="recordedOn" className="mb-1 block text-sm font-medium">Date recorded</label>
        <Input id="recordedOn" type="date" name="recordedOn" className="h-11" defaultValue={toDateInputValue(recording ? recording.recordedOn : fromGig?.date)} />
      </div>

      <RadioGroup legend="Kind" name="kind" options={RECORDING_KIND_LABELS} value={kind} onChange={setKind} />

      {kind === 'SHOW' && (
        <div>
          <span className="mb-1 block text-sm font-medium">Gig</span>
          <Select name="gigId" defaultValue={recording?.gigId ?? fromGig?.id ?? null}>
            <SelectTrigger aria-label="Gig" className="min-h-11 w-full">
              <SelectValue>
                {(value: string | null) => {
                  const gig = gigOptions.find((g) => g.id === value)
                  return gig ? formatGig(gig) : 'None'
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>None</SelectItem>
              {gigOptions.map((g) => (
                <SelectItem key={g.id} value={g.id}>{formatGig(g)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <RadioGroup legend="What it covers" name="coverage" options={COVERAGE_LABELS} value={coverage} onChange={setCoverage} />

      {coverage === 'SET' && (
        <div>
          <label htmlFor="setNumber" className="mb-1 block text-sm font-medium">Set number</label>
          <Input id="setNumber" type="number" name="setNumber" min="1" max="20" step="1" required className="h-11 w-24" defaultValue={recording?.setNumber ?? 1} />
        </div>
      )}

      <div>
        <h2 className="mb-1 text-sm font-medium">Songs, in the order played</h2>
        <RecordingSongPicker songs={songs} initial={recording?.segments} />
      </div>

      <div>
        <label htmlFor="notes" className="mb-1 block text-sm font-medium">Notes</label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          placeholder="Raw mix, second take…"
          className="flex min-h-[72px] w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
          defaultValue={recording?.notes ?? ''}
        />
      </div>

      <div className="border-t pt-4">
        <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            name="showOnPublicSite"
            defaultChecked={recording?.showOnPublicSite ?? false}
            aria-describedby="showOnPublicSite-hint"
            className="size-4"
          />
          Show on the band&apos;s website
        </label>
        <p id="showOnPublicSite-hint" className="text-sm text-muted-foreground">
          The website doesn&apos;t list recordings yet; this marks it for when it does. The whole recording will be
          public. A Google Drive file must also be shared as &ldquo;Anyone with the link&rdquo; for visitors to play it.
        </p>
      </div>

      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending} className="h-11 px-4">
          {pending ? 'Saving…' : recording ? 'Save Changes' : 'Add Recording'}
        </Button>
        <Link href={fromGig ? `/gigs/${fromGig.id}` : '/recordings'} className={buttonVariants({ variant: 'ghost', className: 'h-11 px-4' })}>
          Cancel
        </Link>
      </div>
    </form>
  )
}
