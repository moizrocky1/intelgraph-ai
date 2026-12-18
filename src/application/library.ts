import type { RecordEntry, RequestData, Analysis, Source } from '../core/types.ts'
import { analyze } from './research.ts'
import { splitClaims } from '../core/evidence.ts'
export interface Library {
  all(): Promise<RecordEntry[]>
  save(entry: RecordEntry): Promise<void>
  remove(id: string): Promise<void>
}
export function createEntry(
  request: RequestData,
  analysis: Analysis,
  title: string,
  id: string,
  created: number,
): RecordEntry {
  return {
    ...analysis,
    id,
    title: title || request.text.replace(/\s+/g, ' ').slice(0, 95),
    request,
    created,
    star: false,
    watch: false,
    folder: '',
    edits: {},
  }
}
export function reviewText(doc: RecordEntry) {
  if (doc.request.mode === 'Discover') return doc.items.map((i) => i.claim).join('\n\n')
  let offset = 0,
    output = ''
  for (const [i, s] of splitClaims(doc.request.text).entries()) {
    const at = doc.request.text.indexOf(s, offset)
    output += doc.request.text.slice(offset, at) + (doc.edits[i] ?? s)
    offset = at + s.length
  }
  return output + doc.request.text.slice(offset)
}
export function changes(before: Analysis, after: Analysis) {
  const updates: string[] = []
  for (const s of before.sources) {
    const now = after.sources.find((t) => (s.url ? t.url === s.url : t.id === s.id))
    if (!now) updates.push(s.title + ' no longer returned')
    else if (s.note !== now.note) updates.push(s.title + ' changed')
  }
  for (const s of after.sources)
    if (!before.sources.some((t) => t.url === s.url)) updates.push(s.title + ' added')
  for (const [i, item] of before.items.entries())
    if (after.items[i]?.verdict !== item.verdict) updates.push('Item ' + (i + 1) + ' changed assessment')
  return updates.join(' · ')
}
export function related(entry: RecordEntry, source: Source) {
  return !!source.url && entry.sources.some((s) => s.url === source.url)
}
export async function examples() {
  const data = [
    [
      'AI adoption among developers',
      'Verify',
      '84% of developers use AI tools daily.\n\nIn Stack Overflow’s 2025 survey, 51% of professional developers surveyed reported daily use of AI tools.\n\n84% of software teams pay for an AI coding assistant.',
    ],
    [
      'The global electric vehicle market',
      'Discover',
      'How did global electric car sales change in 2024?',
    ],
    [
      'US e-commerce sales in 2024',
      'Verify',
      'As of May 2025, adjusted US retail e-commerce sales in Q4 2024 reached $308.91 billion.\n\nIn the May 2025 release, unadjusted US retail e-commerce sales were 17.8% of total US retail sales in Q4 2024.\n\nUS retail e-commerce sales fell by $8.55 billion from Q4 2024 to Q1 2025.',
    ],
    [
      'Renewable energy growth worldwide',
      'Discover',
      'How much new renewable power capacity came online in 2024?',
    ],
  ] as const
  return Promise.all(
    data.map(async ([title, mode, text], i) => {
      const request = { text, mode, attachments: [], model: false, web: false }
      const entry = createEntry(request, await analyze(request), title, 'sample-' + i, 0)
      return { ...entry, example: true }
    }),
  )
}
