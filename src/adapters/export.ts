import { reviewText } from '../application/library.ts'
import { statuses, type RecordEntry } from '../core/types.ts'
export function report(d: RecordEntry) {
  const blocks = [
    '# ' + d.title,
    d.request.mode +
      ' · ' +
      d.engine +
      ' · ' +
      (d.example ? 'Example' : new Date(d.checked || d.created).toISOString()),
    ...d.warnings,
  ]
  if (d.request.inputUrl) blocks.push('Original article — ' + d.request.inputUrl)
  if (d.request.mode === 'Verify') blocks.push('## Reviewed draft', reviewText(d))
  else blocks.push(d.request.text)
  blocks.push('## Evidence review')
  d.items.forEach((item, i) => {
    blocks.push(
      '### ' + (i + 1) + '. ' + statuses[item.verdict],
      item.claim,
      item.why +
        ' ' +
        item.ids.map((id) => '[' + (d.sources.findIndex((s) => s.id === id) + 1) + ']').join(' '),
    )
    if (d.edits[i] !== undefined) blocks.push('Edited wording — ' + d.edits[i])
    else if (item.revision) blocks.push('Suggested wording — ' + item.revision)
  })
  if (d.gaps.length) blocks.push('## Open questions', ...d.gaps)
  blocks.push(
    '## References',
    ...d.sources.map(
      (s, i) =>
        '[' + (i + 1) + '] ' + [s.origin, s.title, s.date, s.locator, s.url].filter(Boolean).join(' · '),
    ),
  )
  return blocks.join('\n\n')
}
export function download(d: RecordEntry, json = false) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([json ? JSON.stringify(d, null, 2) : report(d)], {
      type: json ? 'application/json' : 'text/markdown',
    }),
  )
  a.download = d.title.replace(/[^\p{L}\d]+/gu, '-').slice(0, 75) + (json ? '.json' : '.md')
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2500)
}
