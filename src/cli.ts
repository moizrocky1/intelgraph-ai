import { readFileSync } from 'node:fs'
import { lintDraft } from './application/lint.ts'

const args = process.argv.slice(2)
const usage = 'Usage: node src/cli.ts [--json] [--strict] <file.md | ->'
const paths = args.filter((arg) => !['--json', '--strict'].includes(arg))
if (args.includes('--help')) {
  console.log(usage)
  process.exit(0)
}
if (paths.length !== 1 || paths[0].startsWith('--')) {
  console.error(usage)
  process.exit(2)
}
try {
  const path = paths[0]
  const findings = lintDraft(readFileSync(path === '-' ? 0 : path, 'utf8'))
  const errors = findings.filter((item) => !item.valid).length
  if (args.includes('--json'))
    console.log(JSON.stringify({ path, checked: findings.length, errors, findings }, null, 2))
  else {
    for (const item of findings) {
      console.log(
        [path, item.line, item.column].join(':') +
          '  ' +
          (item.valid ? 'OK' : 'ERROR') +
          '  ' +
          item.claim,
      )
      console.log('  ' + item.explanation)
    }
    console.log(
      findings.length +
        ' comparisons checked, ' +
        errors +
        ' arithmetic error' +
        (errors === 1 ? '' : 's') +
        '. Other claims were not assessed.',
    )
  }
  if (args.includes('--strict') && errors) process.exitCode = 1
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not read input')
  process.exitCode = 2
}
