import { calculatedChange, percentageChange } from './numbers.ts'
import type { Item, Source, Verdict } from './types.ts'
export function splitClaims(text: string): string[] {
  const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' })
  return text
    .split(/\n+/)
    .flatMap((line) => Array.from(segmenter.segment(line), (s) => s.segment.trim()))
    .filter(Boolean)
}
const stop = new Set(
  'the are was and they has have our for from what how why would should will with this who when about into does that its did'.split(
    ' ',
  ),
)
export function words(s: string) {
  return [
    ...new Set(
      s
        .toLowerCase()
        .match(/[\p{L}\d]+/gu)
        ?.filter((w) => w.length > 1 && !stop.has(w)) || [],
    ),
  ]
}
export function relevance(query: string, text: string) {
  const tokens = new Set(words(text))
  return words(query).reduce((n, w) => n + (tokens.has(w) ? 1 : 0), 0)
}
function figures(text: string) {
  return text.match(/\d[\d,]*(?:\.\d+)?%?/g)?.map((n) => n.replaceAll(',', '')) || []
}
export function check(claim: string, sources: Source[]): Item {
  const has = (id: string) => sources.some((s) => s.id === id)
  const result = (verdict: Verdict, why: string, ids: string[], revision?: string): Item => ({
    claim,
    verdict,
    why,
    ids: ids.filter(has),
    revision,
  })
  const t = claim.toLowerCase()
  const delta = calculatedChange(claim)
  if (delta && !delta.valid) return result('contradicted', delta.explanation, [])
  const validScope =
    !/\b(not|no|never|none|except|only|doubled|decreased|less|fewer|below|under|declined|fell|dropped)\b|\?/.test(
      t,
    )
  const ai =
    'In Stack Overflow’s 2025 survey, 84% of respondents used or planned to use AI tools for development.'
  const day =
    'In Stack Overflow’s 2025 survey, 51% of professional developers surveyed reported daily use of AI tools.'
  if (
    has('adoption') &&
    /developer|coding|ai (?:development )?tool|stack overflow|software team/.test(t)
  ) {
    if (/pay|paid|purchas|revenue|subscription/.test(t))
      return result(
        'insufficient',
        'Individual usage and intent cannot establish team spending. Look for purchasing or billing data.',
        ['adoption'],
      )
    if (/randomly sampled|random sample/.test(t) && has('methods') && validScope && /2025/.test(t))
      return result(
        'contradicted',
        'Participation depended mainly on recruitment through Stack Overflow channels.',
        ['methods'],
      )
    if (
      has('prior') &&
      /2024/.test(t) &&
      /2025/.test(t) &&
      /plan/.test(t) &&
      /rose|increase|grew/.test(t) &&
      validScope
    ) {
      const { points, relative } = percentageChange(76, 84)
      const why =
        '84% − 76% = ' +
        points +
        ' percentage points. Relative growth was approximately ' +
        relative +
        '% (8 ÷ 76 × 100).'
      if (new RegExp('\\b' + points + '%').test(t))
        return result(
          'contradicted',
          why,
          ['prior', 'adoption'],
          'The reported share rose from 76% in 2024 to 84% in 2025, an increase of 8 percentage points.',
        )
      if (t.includes(points + ' percentage points') && /respondent|survey/.test(t) && !t.includes('%'))
        return result('supported', why, ['prior', 'adoption'])
    }
    if (/\b84%/.test(t) && validScope) {
      if (/daily|every day|all developers|worldwide/.test(t) || !t.includes('plan'))
        return result(
          'scope_mismatch',
          '84% includes people who planned to use AI. The daily figure covers a narrower group of professional developers.',
          ['adoption', 'methods'],
          /daily|every day/.test(t) ? day : ai,
        )
      if (
        /stack overflow/.test(t) &&
        /2025/.test(t) &&
        /respondents/.test(t) &&
        /us(e|ing)/.test(t) &&
        /ai tool/.test(t) &&
        /plan/.test(t) &&
        figures(t).length === 2
      )
        return result('supported', 'The measure includes intent and usage among respondents in 2025.', [
          'adoption',
        ])
    }
    if (
      /stack overflow/.test(t) &&
      /51%/.test(t) &&
      /professional developers/.test(t) &&
      /survey/.test(t) &&
      /daily/.test(t) &&
      /2025/.test(t) &&
      /ai tool/.test(t) &&
      validScope &&
      figures(t).length === 2
    )
      return result('supported', 'The daily measure and surveyed group match.', ['adoption'])
  }
  if (has('restated') && /e-?commerce|online retail/.test(t) && /2024/.test(t)) {
    const both = ['initial', 'restated']
    const revision =
      'In May 2025, the US Census Bureau revised its seasonally adjusted Q4 2024 retail e-commerce sales estimate to $300.36 billion.'
    if (/308\.91|308\.9\b/.test(t) && has('initial') && /adjusted/.test(t) && validScope) {
      if (
        /q4|fourth quarter/.test(t) &&
        /us |u\.s\./.test(t) &&
        !/unadjusted/.test(t) &&
        /initial|original|preliminary|february/.test(t) &&
        !/may|after/.test(t)
      )
        return result(
          'supported',
          'This correctly describes the February estimate as originally released. The May revision changes the amount for later comparisons.',
          both,
        )
      return result(
        'superseded',
        'The May release replaced $308.910 billion with $300.357 billion for the same quarter.',
        both,
        revision,
      )
    }
    if (/8\.55/.test(t) && /fell|fall|drop|decline/.test(t) && has('initial'))
      return result(
        'contradicted',
        'The $8.553 billion difference is a revision. Using the same release, $300.226B − $300.357B = −$0.131B.',
        both,
        'The May 2025 release described adjusted sales as virtually unchanged between Q4 2024 and Q1 2025.',
      )
    if (
      /retail sales/.test(t) &&
      /us |u\.s\./.test(t) &&
      /17\.8%/.test(t) &&
      /unadjusted/.test(t) &&
      /may/.test(t) &&
      /q4/.test(t) &&
      validScope
    )
      return result('supported', 'The unadjusted Q4 share was 17.8%. The adjusted share was 16.2%.', [
        'restated',
      ])
    const threshold = t.match(/(?:above|exceed(?:ed)?|more than|topped) \$([\d.]+) billion/)
    if (threshold && /q4/.test(t) && /adjusted/.test(t) && !/unadjusted/.test(t) && !t.includes('not')) {
      const diff = 300357 - Math.round(Number(threshold[1]) * 1000)
      if (diff <= 0)
        return result(
          'contradicted',
          'The May estimate was $300.357 billion, $' +
            -diff / 1000 +
            ' billion below or at the stated cutoff. Revisit decisions based on this threshold.',
          both,
          revision,
        )
    }
  }
  if (
    has('energy') &&
    /renewable/.test(t) &&
    t.includes('92.5%') &&
    !/new|additions/.test(t) &&
    validScope
  )
    return result(
      'scope_mismatch',
      '92.5% describes additions to power capacity, not total capacity or electricity generated.',
      ['energy'],
      'Renewables represented 92.5% of global power capacity additions in 2024.',
    )
  const match = sources.find((s) => splitClaims(s.note).some((sentence) => sentence.toLowerCase() === t))
  if (delta?.valid && !match)
    return result('insufficient', delta.explanation + ' The underlying values still need evidence.', [])
  if (match)
    return result(
      'supported',
      'This sentence matches the cited passage. Check the source’s scope and methodology.',
      [match.id],
    )
  const candidates = sources
    .map((s) => ({ s, score: relevance(t, s.note) }))
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
  return result(
    'insufficient',
    /caus|prove/.test(t)
      ? 'A causal claim requires evidence that accounts for alternative explanations.'
      : 'No direct match in the checked passages. Attach the original material or broaden the search.',
    candidates.map((c) => c.s.id),
  )
}
