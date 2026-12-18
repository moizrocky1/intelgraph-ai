import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, grounded, uniqueSources } from '../src/application/research.ts'
import { createEntry, reviewText, changes, examples } from '../src/application/library.ts'
import { check, splitClaims } from '../src/core/evidence.ts'
import { calculatedChange, numericMatch, percentageChange } from '../src/core/numbers.ts'
import { catalog } from '../src/core/catalog.ts'
import type { RequestData, Item } from '../src/core/types.ts'
import { articleText } from '../server/extract.ts'
import { isPublic } from '../server/web.ts'
const request: RequestData = {
  mode: 'Verify',
  text: 'Remote work keeps growing.',
  attachments: [],
  web: false,
  model: false,
}
const item: Item = {
  claim: '84% of respondents used AI tools.',
  why: 'test',
  ids: ['adoption'],
  verdict: 'supported',
}
test('separates relative and absolute change', () => {
  assert.deepEqual(percentageChange(20, 25), { relative: 25, points: 5 })
  assert.equal(percentageChange(0, 25).relative, null)
  assert.equal(calculatedChange('Traffic rose by 5% from 20% to 25%.')?.valid, false)
  assert.equal(calculatedChange('Traffic rose by 5 percentage points from 20% to 25%.')?.valid, true)
  assert.equal(check('Traffic rose by 5% from 20% to 25%.', []).verdict, 'contradicted')
  assert.equal(check('Traffic rose by 25% from 20% to 25%.', []).verdict, 'insufficient')
})
test('rejects scale changes, unit switches and invented values', () => {
  assert(numericMatch('$2 billion', '$2,000 million'))
  assert(!numericMatch('$2 billion', '$2 million'))
  assert(!numericMatch('€2 million', '$2 million'))
  assert(!numericMatch('40%', '40 people'))
  assert(!numericMatch('45 MW', '45 GW'))
  assert(!numericMatch('12 percentage points', '12%'))
})
test('edited repeated sentences keep whitespace and decimal points', async () => {
  const text = 'It grew 3.14%.   It grew 3.14%.\nNext line.'
  const d = createEntry({ ...request, text }, await analyze({ ...request, text }), 'T', 'id', 1)
  assert.equal(splitClaims(text).length, 3)
  d.edits[1] = 'Revised.'
  assert.equal(reviewText(d), 'It grew 3.14%.   Revised.\nNext line.')
})
test('declines unsupported evidence without calling adapters', async () => {
  const boom = () => {
    throw Error('access')
  }
  const a = await analyze(request, { search: boom, interpret: boom })
  assert.equal(a.items[0].verdict, 'insufficient')
  assert.equal(a.sources.length, 0)
})
test('rejects unsupported numbers, changed claims and unknown citations', () => {
  for (const change of [
    { ids: ['missing'] },
    { claim: '85% of respondents used AI tools.' },
    { claim: 'Rewritten claim.' },
  ]) {
    const bad = { ...item, ...change }
    assert.equal(grounded(bad, catalog, 'Verify', [item.claim]), null)
  }
  assert.equal(
    grounded({ ...item, claim: '85% of respondents used AI tools.' }, catalog, 'Verify', [
      '85% of respondents used AI tools.',
    ]),
    null,
  )
  assert.equal(
    grounded({ ...item, verdict: 'disputed', ids: ['prior', 'adoption'] }, catalog, 'Verify', [
      item.claim,
    ]),
    null,
  )
})
test('keeps dated examples distinct and records evidence changes', async () => {
  const [a, , b] = await examples()
  assert.equal(a.items[0].verdict, 'scope_mismatch')
  assert.equal(b.items[0].verdict, 'superseded')
  assert.equal(changes(a, a), '')
  assert.match(changes(a, { ...a, sources: [] }), /no longer returned/)
  assert.equal(uniqueSources([...a.sources, ...a.sources]).length, a.sources.length)
})
test('fails visibly when search and model cannot answer', async () => {
  const boom = async () => {
    throw Error('offline')
  }
  const result = await analyze(
    { ...request, attachments: [catalog[0]], web: true, model: true },
    { search: boom, interpret: boom },
  )
  assert.equal(result.items[0].verdict, 'insufficient')
  assert.equal(result.warnings.length, 2)
})
test('parses text, tables and title without scripts or navigation', () => {
  assert.deepEqual(
    articleText(
      '<title>A &amp; B</title><nav>menu</nav><article><p>Hello <em>there</em>.</p><script>ignore</script><table><tr><td>US</td><td>25</td></tr></table></article>',
    ),
    { title: 'A & B', text: 'Hello there.\nUS 25' },
  )
})
test('limits external article imports to public addresses', () => {
  for (const addr of [
    '127.0.0.1',
    '::1',
    '::ffff:127.0.0.1',
    '10.1.0.2',
    '169.254.169.254',
    '192.168.3.9',
    '0.0.0.0',
  ])
    assert(!isPublic(addr))
  assert(isPublic('1.1.1.1'))
})
test('an imported article cannot corroborate itself', async () => {
  const analysis = await analyze(
    { ...request, web: true, inputUrl: 'https://example.org/test' },
    {
      search: async () => [{ ...catalog[0], url: 'https://example.org/test#part' }],
      interpret: async () => {
        throw Error()
      },
    },
  )
  assert.equal(analysis.sources.length, 0)
})
test('keeps sibling article sections and avoids duplicated nested articles', () => {
  const html = '<article>A<article>B</article></article><article>C</article>'
  assert.equal(articleText(html).text, 'A\nB\nC')
})
