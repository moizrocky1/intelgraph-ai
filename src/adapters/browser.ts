import type { Library } from '../application/library.ts'
import type { RequestData, Analysis, Source, RecordEntry } from '../core/types.ts'
export function library(): Library {
  const db = new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('IntelGraph', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('research', { keyPath: 'id' })
    open.onerror = () => reject(Error('Browser storage is unavailable.'))
    open.onsuccess = () => resolve(open.result)
  })
  async function execute<T>(fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const tx = (await db).transaction('research', 'readwrite')
    const result = fn(tx.objectStore('research'))
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(result.result)
      tx.onabort = () => reject(Error('Could not save research. Check storage space.'))
    })
  }
  return {
    all: () => execute<RecordEntry[]>((s) => s.getAll()),
    save: async (d) => {
      await execute((s) => s.put(d))
    },
    remove: async (id) => {
      await execute((s) => s.delete(id))
    },
  }
}
async function post(path: string, data: unknown, signal?: AbortSignal) {
  const r = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal,
  })
  const result = await r.json()
  if (!r.ok) throw Error(result.error || 'Request failed')
  return result
}
export function research(data: RequestData, signal?: AbortSignal): Promise<Analysis> {
  return post('research', data, signal)
}
async function pdf(data: Uint8Array) {
  const { GlobalWorkerOptions, getDocument } = await import('pdfjs-dist')
  GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  const task = getDocument({ data, useWasm: false })
  const doc = await task.promise
  try {
    let text = ''
    for (let i = 1; i <= doc.numPages && text.length <= 70000; i++) {
      const page = await doc.getPage(i)
      text += (await page.getTextContent()).items.map((s) => ('str' in s ? s.str : '')).join(' ') + '\n'
    }
    return text
  } finally {
    await task.destroy()
  }
}
function ensure(text: string) {
  if (!text.trim()) throw Error('No readable text found. Scanned documents need OCR.')
  if (text.length > 70000) throw Error('Use a shorter excerpt of up to 70,000 characters.')
  return text.trim()
}
export async function readUrl(url: string): Promise<Source> {
  const a = await post('read', { url })
  const note = ensure(a.data ? await pdf(Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0))) : a.text)
  return { id: crypto.randomUUID(), title: a.title, origin: a.origin, url: a.url, note }
}
export async function readFile(file: File): Promise<Source> {
  if (file.size > 8000000) throw Error('File exceeds 8 MB.')
  let text = ''
  if (/\.pdf$/i.test(file.name)) text = await pdf(new Uint8Array(await file.arrayBuffer()))
  else if (/\.docx$/i.test(file.name)) {
    const { unzipSync, strFromU8 } = await import('fflate')
    const xml = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (f) => f.name === 'word/document.xml' && f.originalSize < 10e6,
    })['word/document.xml']
    if (!xml) throw Error('Could not read the Word file.')
    const doc = new DOMParser().parseFromString(strFromU8(xml), 'application/xml')
    text = Array.from(doc.getElementsByTagName('w:p'))
      .map((p) => p.textContent)
      .join('\n')
  } else if (/\.(md|txt|csv)$/i.test(file.name)) text = await file.text()
  else throw Error('Choose a PDF, Word, Markdown, CSV or text file.')
  return { id: crypto.randomUUID(), title: file.name, origin: 'Attachment', url: '', note: ensure(text) }
}
