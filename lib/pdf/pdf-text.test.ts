import { describe, it, expect } from 'vitest'
import { splitLongWord, toPdfText } from './pdf-text'

describe('toPdfText', () => {
  it('spells out music symbols and arrows the PDF font lacks', () => {
    expect(toPdfText('B♭ → F♯')).toBe('Bb -> F#')
  })

  it('keeps line breaks, accents and typographic punctuation', () => {
    const text = 'Solo “café” — ½ time…\n\n• Cold ending'
    expect(toPdfText(text)).toBe(text)
  })

  it('composes accents typed as separate characters', () => {
    expect(toPdfText('cafe\u0301')).toBe('café')
  })

  it('shows one ? for any other unsupported character', () => {
    expect(toPdfText('🎸 solo ❤️')).toBe('? solo ?')
  })
})

describe('splitLongWord', () => {
  it('keeps ordinary words whole', () => {
    expect(splitLongWord('instrumental')).toEqual(['instrumental'])
  })

  it('splits very long words without losing characters', () => {
    const link = 'https://example.com/a-long-link'
    const parts = splitLongWord(link)
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.join('')).toBe(link)
  })
})
