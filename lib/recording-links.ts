import type { Recording, RecordingSource } from '@/lib/types'

export type RecordingLink = { url: string; source: RecordingSource; externalId: string | null }

const DRIVE_HOSTS = ['drive.google.com', 'docs.google.com']
const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be']
const ID = /^[\w-]+$/

function driveId(url: URL): string | null {
  return url.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([^/]+)/)?.[1] ?? url.searchParams.get('id')
}

function youtubeId(url: URL): string | null {
  if (url.hostname === 'youtu.be') return url.pathname.split('/')[1] || null
  return url.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1] ?? url.searchParams.get('v')
}

// The link is rendered as an href, so anything but http(s) (javascript:, data:) must be refused here.
export function parseRecordingLink(input: string): RecordingLink | { error: string } {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return { error: 'Enter a full link, starting with https://.' }
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { error: 'Enter a full link, starting with https://.' }
  }

  if (DRIVE_HOSTS.includes(url.hostname)) {
    const id = driveId(url)
    if (!id || !ID.test(id)) return { error: 'Link to a single file in Google Drive, not a folder.' }
    return { url: url.href, source: 'GOOGLE_DRIVE', externalId: id }
  }
  if (YOUTUBE_HOSTS.includes(url.hostname)) {
    const id = youtubeId(url)
    if (!id || !ID.test(id)) return { error: 'Link to a single YouTube video, not a channel or playlist.' }
    return { url: url.href, source: 'YOUTUBE', externalId: id }
  }
  return { url: url.href, source: 'OTHER', externalId: null }
}

// Only YouTube plays inside the app. Drive's own embed (/preview) shows its player but the audio never
// starts there, though the same file plays on drive.google.com (checked in Chrome, Dec 2026, #198).
export function getEmbedUrl({ source, externalId }: Pick<Recording, 'source' | 'externalId'>, startSeconds = 0): string | null {
  if (source !== 'YOUTUBE' || !externalId) return null
  const start = startSeconds > 0 ? `&start=${startSeconds}` : ''
  return `https://www.youtube-nocookie.com/embed/${externalId}?autoplay=1${start}`
}
