import { calculatedChange } from '../core/numbers.ts'

export function lintDraft(text: string) {
  const findings = []
  const sentences = new Intl.Segmenter('en', { granularity: 'sentence' })
  let fence = ''
  for (const [offset, line] of text.split(/\r?\n/).entries()) {
    const marker = line.trimStart().match(/^(~~~+|`{3,})/)?.[0]
    if (marker) {
      if (!fence) fence = marker
      else if (marker.startsWith(fence)) fence = ''
      continue
    }
    if (fence) continue
    for (const { index, segment } of sentences.segment(line)) {
      const claim = segment.trim()
      const result = calculatedChange(claim)
      if (result)
        findings.push({ line: offset + 1, column: index + segment.indexOf(claim) + 1, claim, ...result })
    }
  }
  return findings
}
