import { lookup } from 'node:dns/promises'
import { get } from 'node:https'
import ip from 'ipaddr.js'
import { articleText } from './extract.ts'
import { relevance, words } from '../src/core/evidence.ts'
import type { Source } from '../src/core/types.ts'
const agent = 'IntelGraph/0.1 (local research assistant)'
export function isPublic(address: string) {
  return ip.process(address).range() === 'unicast'
}
export async function fetchArticle(
  raw: string,
  hops = 0,
): Promise<{ body: Buffer; type: string; url: string }> {
  const url = new URL(raw)
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    hops > 3 ||
    url.hostname.startsWith('[')
  )
    throw Error('Use a public HTTPS link without a custom port.')
  const { address, family } = await lookup(url.hostname, { family: 4 })
  if (!isPublic(address)) throw Error('Only public sources are allowed.')
  return new Promise((resolve, reject) => {
    const req = get(
      url,
      {
        headers: { 'User-Agent': agent, Accept: 'text/html, text/plain, application/pdf' },
        family,
        lookup: (_host, _opts, cb) => cb(null, address, family),
        signal: AbortSignal.timeout(12000),
      },
      (res) => {
        const status = res.statusCode || 0
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume()
          resolve(fetchArticle(new URL(res.headers.location, url).href, hops + 1))
          return
        }
        const type = res.headers['content-type'] || ''
        if (status !== 200 || !/^(text\/(plain|html)|application\/pdf)/.test(type)) {
          res.destroy()
          reject(Error('Could not read that source. Try pasting the text.'))
          return
        }
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (buf: Buffer) => {
          size += buf.length
          if (size > 8e6) {
            res.destroy(Error('Source exceeds 8 MB.'))
            return
          }
          chunks.push(buf)
        })
        res.on('error', reject)
        res.on('end', () => resolve({ body: Buffer.concat(chunks), type, url: url.href }))
      },
    )
    req.on('error', reject)
  })
}
export async function page(raw: string) {
  const { type, body, url } = await fetchArticle(raw)
  const origin = new URL(url).hostname.replace(/^www\./, '')
  if (type.startsWith('application/pdf'))
    return { origin, url, title: origin + ' · PDF', data: body.toString('base64'), text: '' }
  if (type.startsWith('text/plain')) return { origin, url, title: origin, text: body.toString() }
  const { title, text } = articleText(body.toString())
  if (text.length < 50) throw Error('No readable text. Try pasting the article.')
  if (text.length > 70000) throw Error('Article exceeds 70,000 characters. Paste a shorter excerpt.')
  return { title: title || origin, origin, url, text }
}
const cached = new Map<string, { until: number; results: Source[] }>()
export async function search(query: string): Promise<Source[]> {
  const saved = cached.get(query)
  if (saved && saved.until > Date.now()) return saved.results
  const headers: Record<string, string> = { 'User-Agent': agent }
  const key = process.env.BRAVE_SEARCH_API_KEY
  let results: Source[] = []
  if (key) {
    const res = await fetch(
      'https://api.search.brave.com/res/v1/web/search?count=6&q=' + encodeURIComponent(query),
      { headers: { ...headers, 'X-Subscription-Token': key }, signal: AbortSignal.timeout(10000) },
    )
    if (!res.ok) throw Error('Search unavailable')
    const links: { url: string }[] = (await res.json()).web?.results || []
    const reads = await Promise.allSettled(
      links.slice(0, 5).map(async ({ url }, i) => {
        const a = await page(url)
        if (!a.text) throw Error()
        const note = a.text
          .split('\n')
          .filter((p) => p.length > 55)
          .sort((x, y) => relevance(query, y) - relevance(query, x))
          .slice(0, 3)
          .join(' ')
          .slice(0, 1400)
        return {
          id: 'web' + i,
          title: a.title,
          url: a.url,
          note,
          origin: a.origin,
          locator: 'Web passage',
        }
      }),
    )
    results = reads.flatMap((r) => (r.status === 'fulfilled' && r.value.note ? [r.value] : []))
  } else {
    const base =
      'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&generator=search&gsrlimit=4&prop=extracts&explaintext=1&exintro=1&exchars=1050&gsrsearch='
    const tokens = words(query).filter(
      (w) =>
        !/^\d/.test(w) &&
        ![
          'worldwide',
          'since',
          'reported',
          'daily',
          'used',
          'using',
          'survey',
          'there',
          'much',
          'many',
          'new',
          'between',
          'more',
          'than',
          'growth',
          'global',
          'current',
          'market',
          'trends',
          'impact',
          'industry',
          'analysis',
          'research',
          'compare',
          'latest',
          'over',
          'increased',
          'its',
          'most',
          'does',
          'were',
          'where',
          'which',
          'these',
          'sales',
          'world',
          'your',
          'why',
          'but',
          'been',
          'their',
          'percentage',
          'percent',
          'during',
          'can',
          'all',
          'has',
          'year',
          'you',
          'are',
          'statistics',
          'recent',
          'companies',
          'big',
        ].includes(w),
    )
    for (const terms of [tokens.slice(0, 6), tokens.slice(0, 3)]) {
      if (!terms.length) break
      const res = await fetch(base + encodeURIComponent(terms.join(' ')), {
        headers,
        signal: AbortSignal.timeout(9500),
      })
      if (!res.ok) throw Error('Search unavailable')
      const json = await res.json()
      if (json.error) throw Error('Search unavailable')
      const pages: { pageid: number; title: string; extract: string; index: number }[] =
        json.query?.pages || []
      results = pages
        .sort((a, b) => a.index - b.index)
        .filter((p) => p.extract && p.extract.length > 90 && !p.extract.includes('may refer to:'))
        .map((p) => ({
          id: 'wiki' + p.pageid,
          origin: 'Wikipedia',
          title: p.title,
          note: p.extract.trim(),
          url: 'https://en.wikipedia.org/?curid=' + p.pageid,
          locator: 'Lead section · secondary source',
        }))
      if (results.length) break
    }
  }
  if (cached.size >= 60) cached.delete(cached.keys().next().value!)
  cached.set(query, { until: Date.now() + 300000, results })
  return results
}
