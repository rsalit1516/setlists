'use client'

import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { Input } from '@/components/ui/input'

type PickedSong = { key: string; segmentId: string; songId: string; title: string }

const MAX_MATCHES = 8
const iconButtonClass =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30'

// The same song can be picked twice: medleys often return to the song they started with.
export function RecordingSongPicker({
  songs,
  initial = [],
}: {
  songs: { id: string; title: string }[]
  initial?: { id: string; songId: string; title: string }[]
}) {
  const [picked, setPicked] = useState<PickedSong[]>(() =>
    initial.map((s) => ({ key: s.id, segmentId: s.id, songId: s.songId, title: s.title }))
  )
  const [search, setSearch] = useState('')
  const nextKey = useRef(0)

  const query = search.trim().toLowerCase()
  const matches = query ? songs.filter((s) => s.title.toLowerCase().includes(query)).slice(0, MAX_MATCHES) : []

  function add(song: { id: string; title: string }) {
    setPicked((p) => [...p, { key: `new-${nextKey.current++}`, segmentId: '', songId: song.id, title: song.title }])
    setSearch('')
  }

  function move(index: number, by: 1 | -1) {
    setPicked((p) => {
      const next = [...p]
      ;[next[index], next[index + by]] = [next[index + by], next[index]]
      return next
    })
  }

  return (
    <div>
      {picked.length > 0 && (
        <ol aria-label="Songs in this recording" className="mb-2 divide-y rounded-md border">
          {picked.map((song, i) => (
            <li key={song.key} className="flex items-center pl-3">
              <input type="hidden" name="songIds" value={song.songId} />
              <input type="hidden" name="segmentIds" value={song.segmentId} />
              <span className="min-w-0 flex-1 truncate text-sm">
                {i + 1}. {song.title}
              </span>
              <button type="button" aria-label={`Move ${song.title} up`} disabled={i === 0} onClick={() => move(i, -1)} className={iconButtonClass}>
                <ArrowUp className="size-4" />
              </button>
              <button type="button" aria-label={`Move ${song.title} down`} disabled={i === picked.length - 1} onClick={() => move(i, 1)} className={iconButtonClass}>
                <ArrowDown className="size-4" />
              </button>
              <button type="button" aria-label={`Remove ${song.title}`} onClick={() => setPicked((p) => p.filter((s) => s.key !== song.key))} className={iconButtonClass}>
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ol>
      )}

      <Input
        type="search"
        aria-label="Find a song to add"
        placeholder="Type a song title to add it…"
        autoComplete="off"
        className="h-11"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          e.preventDefault()
          if (matches[0]) add(matches[0])
        }}
      />
      {query && matches.length === 0 && <p className="mt-2 text-sm text-muted-foreground">No songs match.</p>}
      {matches.length > 0 && (
        <ul aria-label="Matching songs" className="mt-1 divide-y rounded-md border">
          {matches.map((song) => (
            <li key={song.id}>
              <button type="button" onClick={() => add(song)} className="min-h-11 w-full px-3 text-left text-sm hover:bg-muted">
                {song.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
