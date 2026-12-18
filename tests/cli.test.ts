import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { lintDraft } from '../src/application/lint.ts'

test('checks direction and requested precision without double rounding', () => {
  const results = lintDraft(
    'The rate fell from 3% to 2%, a decrease of 33.33%. It rose by 2 percentage points from 5% to 3%.',
  )
  assert.deepEqual(
    results.map((f) => f.valid),
    [true, false],
  )
  assert.equal(lintDraft('Signups rose by 13% from 8% to 9%.')[0].valid, true)
})
test('abstains on undefined ratios, unrelated rates and approximate wording', () => {
  for (const text of [
    'Revenue rose by 4% from 0% to 4%.',
    'A 3% commission applied as sales moved from 10% to 20%.',
    'Sales grew by about 8% from 10% to 11%.',
  ])
    assert.equal(lintDraft(text).length, 0)
})
test('preserves location after Markdown fences and blank lines', () => {
  const sentence = 'Retention rose by 5% from 30% to 35%.'
  const rows = lintDraft(['~~~', sentence, '~~~', '', '  ' + sentence].join('\r\n'))
  assert.equal(rows.length, 1)
  assert.equal(rows[0].line, 5)
  assert.equal(rows[0].column, 3)
})
test('strict CI exit codes, JSON and stdin', () => {
  const run = (args: string[], input = '') =>
    spawnSync(process.execPath, ['src/cli.ts', ...args], { encoding: 'utf8', input })
  const demo = run(['--strict', '--json', 'examples/brief.md'])
  assert.equal(demo.status, 1)
  assert.equal(JSON.parse(demo.stdout).errors, 1)
  assert.equal(run(['--strict', '-'], 'It grew by 50% from 2% to 3%.').status, 0)
  assert.equal(run(['--invalid']).status, 2)
})
