// The PDF uses the built-in Helvetica, which only has the Windows-1252 characters. Anything else
// prints as a different, wrong character (B♭ came out as "Bm"), so spell those out instead.
const REPLACEMENTS: Record<string, string> = {
  '♭': 'b',
  '♯': '#',
  '→': '->',
  '←': '<-',
  '\t': '    ',
}

const UNSUPPORTED = /[^\n\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/gu
const JOINERS = /[\u200d\ufe0e\ufe0f]/g

export function toPdfText(text: string): string {
  return text
    .normalize('NFC')
    .replace(JOINERS, '')
    .replace(UNSUPPORTED, (char) => REPLACEMENTS[char] ?? '?')
}

const LONGEST_WHOLE_WORD = 16

// Keeps ordinary words whole and lets very long ones (links) break instead of running into the
// next column.
export function splitLongWord(word: string): string[] {
  return word.length <= LONGEST_WHOLE_WORD ? [word] : (word.match(/.{1,4}/gu) ?? [word])
}
