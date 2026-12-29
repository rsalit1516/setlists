'use client'

import { useState } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'
import { getEmbedUrl } from '@/lib/recording-links'
import { RECORDING_OPEN_LABELS } from '@/lib/types'
import type { Recording } from '@/lib/types'

// The embed loads only after Play, so a page with many recordings doesn't start a player for each. The
// page can't tell when YouTube refuses to embed a video, so the open link is always there.
export function RecordingPlayer({
  recording,
  startSeconds,
}: {
  recording: Pick<Recording, 'title' | 'url' | 'source' | 'externalId'>
  startSeconds?: number
}) {
  const [open, setOpen] = useState(false)
  const embedUrl = getEmbedUrl(recording, startSeconds)

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {embedUrl && (
          <Button
            type="button"
            className="h-11 px-4"
            aria-expanded={open}
            aria-label={`${open ? 'Close' : 'Play'} ${recording.title}`}
            onClick={() => setOpen(!open)}
          >
            {open ? 'Close' : 'Play'}
          </Button>
        )}
        <a
          href={recording.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: embedUrl ? 'outline' : 'default', className: 'h-11 px-3' })}
        >
          {RECORDING_OPEN_LABELS[recording.source]}
        </a>
      </div>
      {open && embedUrl && (
        <iframe
          src={embedUrl}
          title={recording.title}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          className="mt-3 aspect-video w-full rounded-md border bg-black"
        />
      )}
    </div>
  )
}
