import { describe, it, expect } from 'vitest'
import { getEmbedUrl, parseRecordingLink } from './recording-links'

describe('parseRecordingLink', () => {
  it.each([
    ['https://drive.google.com/file/d/1aB-c_D/view?usp=drivesdk', 'GOOGLE_DRIVE', '1aB-c_D'],
    ['https://drive.google.com/file/u/1/d/1aB-c_D/view', 'GOOGLE_DRIVE', '1aB-c_D'],
    ['https://drive.google.com/open?id=1aB-c_D', 'GOOGLE_DRIVE', '1aB-c_D'],
    ['https://www.youtube.com/watch?v=abc_123-XYZ&t=90', 'YOUTUBE', 'abc_123-XYZ'],
    ['https://youtu.be/abc_123-XYZ?si=share', 'YOUTUBE', 'abc_123-XYZ'],
    ['https://m.youtube.com/live/abc_123-XYZ', 'YOUTUBE', 'abc_123-XYZ'],
    ['https://youtube.com/shorts/abc_123-XYZ', 'YOUTUBE', 'abc_123-XYZ'],
    ['https://example.com/show.mp3', 'OTHER', null],
  ])('reads %s', (url, source, externalId) => {
    expect(parseRecordingLink(` ${url} `)).toEqual({ url, source, externalId })
  })

  it.each([
    'not a link',
    '',
    'drive.google.com/file/d/abc/view',
    'javascript:alert(1)',
    'data:text/html,hi',
    'https://drive.google.com/drive/folders/1aBcD',
    'https://www.youtube.com/@someband',
    'https://www.youtube.com/playlist?list=PL123',
  ])('refuses %j', (url) => {
    expect(parseRecordingLink(url)).toEqual({ error: expect.any(String) })
  })

  it('does not take a lookalike host for Drive or YouTube', () => {
    expect(parseRecordingLink('https://youtube.com.example.com/watch?v=abc')).toMatchObject({ source: 'OTHER' })
  })
})

describe('getEmbedUrl', () => {
  it('gives YouTube videos a player address, and nothing else', () => {
    expect(getEmbedUrl({ source: 'YOUTUBE', externalId: 'abc' })).toBe('https://www.youtube-nocookie.com/embed/abc?autoplay=1')
    expect(getEmbedUrl({ source: 'GOOGLE_DRIVE', externalId: 'abc' })).toBeNull()
    expect(getEmbedUrl({ source: 'OTHER', externalId: null })).toBeNull()
  })

  it('can start partway through', () => {
    expect(getEmbedUrl({ source: 'YOUTUBE', externalId: 'abc' }, 95)).toBe('https://www.youtube-nocookie.com/embed/abc?autoplay=1&start=95')
  })
})
