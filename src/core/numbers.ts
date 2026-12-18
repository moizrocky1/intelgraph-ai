// Units and ratios have explicit dimensions.
export function percentageChange(a: number, b: number) {
  return {
    points: Number((b - a).toFixed(3)),
    relative: a ? Number((((b - a) * 100) / a).toFixed(1)) : null,
  }
}
export function calculatedChange(text: string) {
  const result = text.match(/\bfrom\s+(\d+(?:\.\d+)?)\s*%\s+to\s+(\d+(?:\.\d+)?)\s*%/i)
  if (!result) return
  const rest = text.replace(result[0], '')
  // Require explicit change language. Avoid comparing a third, unrelated metric.
  const direction = rest.match(
    /\b(rose|rise|grew|growth|gain|increase[d]?|fell|decline[d]?|decrease[d]?|drop(?:ped)?|fall)\s+(?:(?:by|of)\s+)?(\d+(?:\.\d+)?)\s*(%|percentage points?\b)/i,
  )
  if (
    !direction ||
    /\b(not|never|approximately|about|around|roughly|nearly|less than|more than)\b/i.test(rest) ||
    (rest.match(/\d+(?:\.\d+)?\s*(%|percentage points?\b)/gi) || []).length !== 1
  )
    return
  const [, verb, amount, unit] = direction
  const [before, after] = [result[1], result[2]]
  const decimals = amount.split('.')[1]?.length || 0
  const precision = Math.max(...[before, after].map((n) => n.split('.')[1]?.length || 0))
  if (precision > 8 || decimals > 8 || [before, after, amount].some((n) => n.length > 18)) return
  // Scale decimal strings into integers and round the ratio only at the author's precision.
  const scale = 10n ** BigInt(precision)
  const scaled = (n: string) => {
    const [whole, fraction = ''] = n.split('.')
    return BigInt(whole) * scale + BigInt(fraction.padEnd(precision, '0'))
  }
  const a = scaled(before),
    b = scaled(after)
  const relative = unit === '%'
  if (relative && !a) return
  const distance = b > a ? b - a : a - b
  const numerator = distance * (relative ? 100n : 1n) * 10n ** BigInt(decimals)
  const denominator = relative ? a : scale
  const rounded = (2n * numerator + denominator) / (2n * denominator)
  const up = /^(rose|rise|grew|growth|gain|increase)/i.test(verb)
  const valid = (up ? b > a : b < a) && rounded === BigInt(amount.replace('.', ''))
  const points = Number(b - a) / Number(scale)
  const change = a ? Number(((Number(b - a) * 100) / Number(a)).toFixed(Math.max(2, decimals))) : null
  const explanation =
    after +
    '% − ' +
    before +
    '% = ' +
    points +
    ' percentage points. ' +
    (change === null
      ? 'Relative change is undefined from zero.'
      : 'Relative change is ' + change + '%.') +
    ' This checks the arithmetic only.'
  return { valid, explanation }
}
const scales: Record<string, number> = {
  thousand: 1e3,
  million: 1e6,
  billion: 1e9,
  trillion: 1e12,
  k: 1e3,
  m: 1e6,
  bn: 1e9,
  t: 1e12,
}
export function quantities(text: string) {
  const tokens = text.matchAll(
    /([$€£])?([+-]?\d[\d,]*(?:\.\d+)?)(?:\s*(thousand|million|billion|trillion|bn|k|m|t)\b)?(?:\s*(%|percent(?:age points?)?\b|usd\b|eur\b|gbp\b|gw\b|mw\b|kw\b|kg\b|km\b|miles\b|years\b))?/gi,
  )
  return Array.from(tokens, ([, currency, val, scale, unit]) => {
    const raw = currency || unit?.toLowerCase() || ''
    const dim: Record<string, string> = {
      $: 'usd',
      '€': 'eur',
      '£': 'gbp',
      percent: '%',
      'percentage point': 'pp',
      'percentage points': 'pp',
    }
    return {
      value: Number(val.replaceAll(',', '')) * (scales[scale?.toLowerCase()] || 1),
      unit: dim[raw] ?? raw,
    }
  })
}
export function numericMatch(claim: string, notes: string) {
  const available = quantities(notes)
  return quantities(claim).every((n) => available.some((a) => a.unit === n.unit && a.value === n.value))
}
