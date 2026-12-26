'use client'

import { useOptimistic, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CheckIcon, ChevronDownIcon } from 'lucide-react'
import { saveSongsFilters } from '@/app/songs/actions'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export type FilterOption = { value: string; label: string; count: number }

type Selection = { statuses: string[]; genreIds: string[] }

const MAX_LISTED = 2

function summarize(options: FilterOption[], selected: string[]): string {
  const labels = options.filter((option) => selected.includes(option.value)).map((option) => option.label)
  if (labels.length === 0) return 'All'
  return labels.length > MAX_LISTED ? `${labels.length} selected` : labels.join(', ')
}

function FilterDropdown({
  name,
  options,
  selected,
  onChange,
}: {
  name: string
  options: FilterOption[]
  selected: string[]
  onChange: (selected: string[]) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'h-11 max-w-full gap-1.5 px-3.5',
          selected.length > 0 && 'border-primary bg-primary/15 hover:bg-primary/25 aria-expanded:bg-primary/25'
        )}
      >
        <span className="font-normal text-muted-foreground">{name}:</span>{' '}
        <span className="truncate font-semibold">{summarize(options, selected)}</span>
        <ChevronDownIcon aria-hidden className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        {options.map((option) => {
          const checked = selected.includes(option.value)
          return (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={checked}
              label={option.label}
              onCheckedChange={(next) =>
                onChange(next ? [...selected, option.value] : selected.filter((value) => value !== option.value))
              }
              className="min-h-11 gap-2.5 px-2.5 [&>[data-slot=dropdown-menu-checkbox-item-indicator]]:hidden"
            >
              <span
                aria-hidden
                className={cn(
                  'flex size-4.5 shrink-0 items-center justify-center rounded border',
                  checked ? 'border-primary bg-primary' : 'border-muted-foreground'
                )}
              >
                {checked && <CheckIcon className="size-3.5 stroke-primary-foreground" />}
              </span>
              <span className="flex-1">{option.label}</span>{' '}
              <span className="text-muted-foreground tabular-nums">{option.count}</span>
            </DropdownMenuCheckboxItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Saves through a Server Action, never a <Link> to a GET route: Next.js prefetches visible links, which
// silently changed the saved filter just by viewing the page (#72, #184).
export function SongFilters({
  statusOptions,
  genreOptions,
  statuses,
  genreIds,
  shown,
  total,
}: {
  statusOptions: FilterOption[]
  genreOptions: FilterOption[]
  statuses: string[]
  genreIds: string[]
  shown: number
  total: number
}) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [selection, setSelection] = useOptimistic<Selection>({ statuses, genreIds })
  const isFiltered = selection.statuses.length > 0 || selection.genreIds.length > 0

  function save(next: Selection) {
    startTransition(async () => {
      setSelection(next)
      await saveSongsFilters(next.statuses, next.genreIds)
      // Filters in the URL win over the saved ones, so a bookmarked ?status= would undo this change.
      if (window.location.search) router.replace('/songs', { scroll: false })
    })
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 print:hidden">
      <FilterDropdown
        name="Status"
        options={statusOptions}
        selected={selection.statuses}
        onChange={(next) => save({ ...selection, statuses: next })}
      />
      {genreOptions.length > 0 && (
        <FilterDropdown
          name="Genre"
          options={genreOptions}
          selected={selection.genreIds}
          onChange={(next) => save({ ...selection, genreIds: next })}
        />
      )}
      {isFiltered && (
        <Button
          variant="link"
          className="h-11 px-2 text-accent-1-foreground underline"
          onClick={() => save({ statuses: [], genreIds: [] })}
        >
          Clear filters
        </Button>
      )}
      <p role="status" className="ml-auto text-sm text-muted-foreground">
        {isFiltered ? `${shown} of ${total} songs` : `${total} ${total === 1 ? 'song' : 'songs'}`}
      </p>
    </div>
  )
}
