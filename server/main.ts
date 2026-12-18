import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { analyze } from '../src/application/research.ts'
import { search, page } from './web.ts'
import { interpret, available } from './model.ts'
import type { RequestData, Source } from '../src/core/types.ts'
const port = Number(process.env.PORT || 4173)
const dev = process.argv.includes('--dev')
const vite = dev
  ? await (
      await import('vite')
    ).createServer({ server: { middlewareMode: true, hmr: false }, appType: 'spa' })
  : null
const dist = resolve('dist')
let active = 0
function parse(body: RequestData): RequestData {
  if (
    !['Verify', 'Discover'].includes(body.mode) ||
    typeof body.text !== 'string' ||
    !body.text.trim() ||
    body.text.length > 70000 ||
    !Array.isArray(body.attachments) ||
    body.attachments.length > 5
  )
    throw Error('Enter a claim or question under 70,000 characters and up to five references.')
  const attachments = body.attachments.map((s: Source, i) => {
    if (
      typeof s.note !== 'string' ||
      s.note.length > 70000 ||
      typeof s.title !== 'string' ||
      typeof s.url !== 'string' ||
      (s.url && !/^https:\/\//i.test(s.url))
    )
      throw Error('Invalid reference.')
    return {
      id: 'file' + i,
      note: s.note,
      title: s.title,
      url: s.url,
      origin: s.url ? new URL(s.url).hostname : 'Your attachment',
      locator: 'Provided reference',
    }
  })
  return {
    mode: body.mode,
    text: body.text,
    inputUrl: typeof body.inputUrl === 'string' ? body.inputUrl : undefined,
    web: body.web === true,
    model: body.model === true,
    attachments,
  }
}
createServer(async (req, res) => {
  const host = req.headers.host
  if (
    !['localhost:' + port, '127.0.0.1:' + port].includes(host || '') ||
    (req.headers.origin && req.headers.origin !== 'http://' + host)
  ) {
    res.writeHead(403).end()
    return
  }
  const path = req.url!.split('?')[0]
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (!path.startsWith('/api/')) {
    if (vite) {
      vite.middlewares(req, res)
      return
    }
    const file = resolve(dist, '.' + (path === '/' ? '/index.html' : path))
    if (!file.startsWith(dist + sep)) {
      res.writeHead(404).end()
      return
    }
    const mime: Record<string, string> = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.mjs': 'text/javascript',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.woff2': 'font/woff2',
    }
    try {
      const data = await readFile(file)
      res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream')
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; frame-ancestors 'none'",
      )
      res.end(data)
    } catch {
      res.writeHead(404).end()
    }
    return
  }
  const send = (data: unknown, status = 200) => {
    res
      .writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      .end(JSON.stringify(data))
  }
  if (path === '/api/status')
    return send({
      model: await available(),
      search: process.env.BRAVE_SEARCH_API_KEY ? 'Brave' : 'Wikipedia',
    })
  if (path === '/api/health') return send({ ok: true, active })
  if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json'))
    return send({ error: 'Expected JSON' }, 400)
  if (active >= 4) return send({ error: 'Busy. Try again in a moment.' }, 429)
  active++
  const start = performance.now()
  try {
    const chunks: Buffer[] = []
    let bytes = 0
    for await (const chunk of req) {
      bytes += chunk.length
      if (bytes > 2e6) throw Error('Input is too large.')
      chunks.push(chunk)
    }
    const body = JSON.parse(Buffer.concat(chunks).toString())
    const controller = new AbortController()
    res.on('close', () => {
      if (!res.writableEnded) controller.abort()
    })
    if (path === '/api/research')
      send(
        await analyze(parse(body), {
          search,
          interpret: (data, notes, claims) => interpret(data, notes, claims, controller.signal),
        }),
      )
    else if (path === '/api/read') send(await page(body.url))
    else send({ error: 'Not found' }, 404)
  } catch (e) {
    send({ error: e instanceof Error ? e.message : 'Request failed' }, 400)
  } finally {
    active--
    console.log(
      JSON.stringify({
        event: path === '/api/read' ? 'read' : 'review',
        status: res.statusCode,
        ms: Math.round(performance.now() - start),
      }),
    )
  }
}).listen(port, process.env.CONTAINER_MODE === '1' ? '0.0.0.0' : '127.0.0.1', () =>
  console.log('IntelGraph at http://localhost:' + port),
)
