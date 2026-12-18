import { readFileSync } from 'node:fs'
import { check } from '../src/core/evidence.ts'
import { catalog } from '../src/core/catalog.ts'
const { cases, sources } = JSON.parse(readFileSync(new URL('claims.json', import.meta.url), 'utf8'))
let passed = 0
for (const c of cases) {
  const selected = c.sources.map((id: string) =>
    catalog.find((s) => s.url.split('#')[0] === sources[id].url),
  )
  const decision = check(c.claim, selected)
  console.log(c.id, c.expected === decision.verdict ? 'PASS' : 'FAIL', decision.verdict, c.expected)
  if (c.expected === decision.verdict) passed++
}
console.log(
  passed +
    '/' +
    cases.length +
    ' development cases. Labels were visible during development. This is not an independent accuracy estimate.',
)
if (passed < cases.length) process.exitCode = 1
