import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  const testPdf = await browser.newPage()
  await testPdf.setContent('<p>The river is 215 miles long.</p>')
  const pdf = await testPdf.pdf()
  await testPdf.close()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text())
  })
  page.setDefaultTimeout(5000)
  await page.goto('http://localhost:' + (process.env.PORT || '4173'))
  await page.getByText('AI adoption among developers', { exact: true }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [1024, 768],
    [320, 720],
  ]) {
    await page.setViewportSize({ width, height })
    await page.screenshot({ path: '/tmp/intelgraph-' + width + '.png' })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.setViewportSize({ width: 1360, height: 880 })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  await page.getByText('AI adoption among developers', { exact: true }).click()
  await page.screenshot({ path: '/tmp/intelgraph-report.png' })
  await click('Apply edit')
  await click('Draft')
  assert.match(await page.locator('.draft').textContent(), /51%/)
  await page.reload()
  await page.getByText('AI adoption among developers', { exact: true }).click()
  await click('Undo')
  await click('Star')
  await click('Watch for changes')
  await click('Export')
  const download = page.waitForEvent('download')
  await click('Markdown report')
  assert((await download).suggestedFilename().endsWith('.md'))
  await click('Back')
  await click('New research')
  await click('Search the web')
  await page.locator('#prompt').fill('84% of developers use AI tools daily.')
  await click('Start research')
  await page.getByText('Misleading', { exact: true }).waitFor()
  await click('Options')
  await page.locator('dialog select').selectOption('Technology')
  await click('Save')
  await click('Technology')
  await page.locator('.item').first().click()
  await click('Back')
  await click('New research')
  await click('Attach file or source')
  await page.getByLabel('Open document').setInputFiles({
    name: 'Example.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Imported text.'),
  })
  await page.getByText('Add material').waitFor({ state: 'hidden' })
  assert.equal(await page.locator('#prompt').inputValue(), 'Imported text.')
  await click('New research')
  await click('Attach file or source')
  await page
    .getByLabel('Open document')
    .setInputFiles({ name: 'Example.pdf', mimeType: 'application/pdf', buffer: pdf })
  await page.getByText('Add material').waitFor({ state: 'hidden', timeout: 10000 })
  assert.match(await page.locator('#prompt').inputValue(), /215 miles/)
  await click('New research')
  await click('Discover')
  await click('Search the web')
  await page.locator('#prompt').fill('Unknown sample topic')
  await click('Start research')
  await page.getByText(/No findings yet/).waitFor()
  await click('Research gaps')
  await page.setViewportSize({ width: 375, height: 800 })
  await click('Open sidebar')
  await click('Search')
  await page.getByRole('searchbox').fill('Unknown')
  await page.locator('dialog .item').first().click()
  await click('Options')
  await click('Delete research')
  await click('Confirm')
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
