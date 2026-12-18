import { numericMatch } from '../core/numbers.ts'
import { check, splitClaims, relevance } from '../core/evidence.ts'
import { referenceNotes } from '../core/catalog.ts'
import type { Source, RequestData, Analysis, Item, Verdict } from '../core/types.ts'
export interface ResearchPorts {
  search: (query: string) => Promise<Source[]>
  interpret: (
    request: RequestData,
    passages: Source[],
    claims: string[],
  ) => Promise<{ items: Item[]; gaps: string[]; engine: string }>
}
export function uniqueSources(sources: Source[]) {
  return [...new Map(sources.map((s) => [s.url || s.id, s])).values()]
}
const verdicts: Verdict[] = [
  'supported',
  'insufficient',
  'contradicted',
  'scope_mismatch',
  'superseded',
  'disputed',
]
export function grounded(item: Item, sources: Source[], mode: string, claims: string[]): Item | null {
  if (
    !item ||
    typeof item.claim !== 'string' ||
    !item.claim.trim() ||
    typeof item.why !== 'string' ||
    !Array.isArray(item.ids)
  )
    return null
  if (mode === 'Verify' && (!claims.includes(item.claim) || !verdicts.includes(item.verdict)))
    return null
  if (mode === 'Discover' && !['inference', 'finding'].includes(item.verdict)) return null
  const refs = sources.filter((s) => item.ids.includes(s.id))
  if (!refs.length || item.ids.some((id) => !refs.some((ref) => ref.id === id))) return null
  if (item.verdict === 'disputed' && new Set(refs.map((s) => s.origin)).size < 2) return null
  const notes = refs.map((s) => s.note).join(' ')
  if (['supported', 'finding', 'inference'].includes(item.verdict) && !numericMatch(item.claim, notes))
    return null
  if (['supported', 'finding'].includes(item.verdict) && relevance(item.claim, notes) < 2) return null
  const revision =
    typeof item.revision === 'string' && numericMatch(item.revision, notes) ? item.revision : undefined
  return {
    claim: item.claim,
    verdict: item.verdict,
    why: item.why,
    ids: refs.map((s) => s.id),
    revision,
  }
}
export async function analyze(request: RequestData, ports?: ResearchPorts): Promise<Analysis> {
  const { text, mode, web, model, attachments } = request
  const warnings: string[] = []
  let live: Source[] = []
  const sentences = splitClaims(text)
  if (web && ports) {
    const queries =
      mode === 'Verify'
        ? Array.from(new Set([...sentences.filter((s) => /\d/.test(s)), ...sentences])).slice(0, 3)
        : [text]
    try {
      const results = await Promise.allSettled(queries.map((query) => ports.search(query.slice(0, 240))))
      if (results.every((r) => r.status === 'rejected')) throw Error()
      if (results.some((r) => r.status === 'rejected'))
        warnings.push('Some live searches failed. Inspect coverage before relying on the results.')
      if (mode === 'Verify' && sentences.length > 3)
        warnings.push(
          'Web search covered up to three sentences, prioritizing numerical claims. Other checks use the same evidence.',
        )
      live = results.flatMap((r) =>
        r.status === 'fulfilled' ? r.value.slice(0, queries.length > 1 ? 2 : 4) : [],
      )
      if (!live.length)
        warnings.push('No live results matched. Only local and attached material was available.')
    } catch {
      warnings.push('Live search unavailable. Results use local and attached material only.')
    }
  }
  const sources = uniqueSources([...attachments, ...live, ...referenceNotes(text)]).filter(
    (source) => !request.inputUrl || source.url.split('#')[0] !== request.inputUrl.split('#')[0],
  )
  const claims = sentences.slice(0, 80)
  if (sentences.length > 80 && mode === 'Verify')
    warnings.push('Only the first 80 sentences were checked. Split the rest into another review.')
  const verify = mode === 'Verify'
  let items: Item[] = verify
    ? claims.map((c) => check(c, sources))
    : sources.map((s) => ({
        claim: s.note.slice(0, 650),
        why: s.locator || s.origin,
        ids: [s.id],
        verdict: 'finding',
      }))
  let engine = 'Reference checks'
  let gaps: string[] = verify
    ? []
    : sources.length
      ? [
          'Check whether the source population and date match the decision you are making.',
          'Find an independent estimate using the same definition and time period.',
        ]
      : ['Add a reference or enable web search to find evidence for this question.']
  if (!verify && sources.some((s) => s.id === 'adoption'))
    gaps = [
      'What fraction of target teams pay for a tool? Usage surveys cannot establish purchasing behavior.',
      'How do adoption rates differ outside Stack Overflow’s recruitment channels?',
    ]
  if (model && ports && sources.length) {
    const pending = verify ? items.filter((i) => i.verdict === 'insufficient').map((i) => i.claim) : []
    if (verify && pending.length > 12)
      warnings.push(
        'The local model reviewed up to 12 unresolved sentences. The other sentences received reference checks.',
      )
    if (!verify || pending.length) {
      try {
        const extra = await ports.interpret(request, sources, pending.slice(0, 12))
        const clean = extra.items
          .slice(0, 20)
          .map((i) => grounded(i, sources, mode, pending.slice(0, 12)))
          .filter((i): i is Item => !!i)
        if (clean.length) {
          items = verify ? items.map((i) => clean.find((j) => j.claim === i.claim) ?? i) : clean
          engine = extra.engine + ' + reference checks'
          if (extra.gaps?.length) gaps = extra.gaps.filter((g) => typeof g === 'string').slice(0, 6)
        } else warnings.push('No additional model findings passed citation checks.')
      } catch {
        warnings.push('Model unavailable or response invalid. Showing reference checks only.')
      }
    }
  }
  if (!sources.length && verify)
    warnings.push('No matching sources. Unverified claims need more evidence.')
  return { sources, items, engine, warnings, gaps }
}
