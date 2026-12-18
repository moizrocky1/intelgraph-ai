import { useRef, useState } from 'react'
import {
  ArrowUp,
  Globe2,
  Paperclip,
  Link2,
  FileUp,
  FileText,
  X,
  Plus,
  BookOpen,
  LoaderCircle,
  Square,
} from 'lucide-react'
import type { Mode, RequestData, Source } from '../core/types'
import { readFile, readUrl } from '../adapters/browser'
import { Kind, Modal } from './Common'
export function Composer({
  draft,
  onChange,
  start,
  busy,
  stop,
  search,
  autoFocus,
}: {
  draft: RequestData
  onChange: (d: RequestData) => void
  start: (d: RequestData, title?: string) => void
  busy: string
  stop: () => void
  search: string
  autoFocus: boolean
}) {
  const [attach, setAttach] = useState(false),
    [link, setLink] = useState(''),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const name = useRef('')
  const verify = draft.mode === 'Verify'
  const update = (value: Partial<RequestData>) => {
    onChange({ ...draft, ...value })
    setError('')
  }
  const add = async (file: Promise<Source>, asInput = false) => {
    setError('')
    setLoading(true)
    try {
      const source = await file
      if (asInput) {
        name.current = source.title
        update({ text: source.note, inputUrl: undefined, mode: 'Verify' })
      } else if (draft.attachments.length < 5) update({ attachments: [...draft.attachments, source] })
      else throw Error('Up to five references per review.')
      setAttach(false)
      setLink('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  async function run() {
    if (busy || loading) return
    const text = draft.text.trim()
    if (!text) {
      field.current?.focus()
      setError(
        verify ? 'Paste a statement or attach a document first.' : 'Enter a research question first.',
      )
      return
    }
    if (/^https?:\/\/\S+$/i.test(text)) {
      setLoading(true)
      try {
        const src = await readUrl(text)
        start({ ...draft, text: src.note, inputUrl: src.url, mode: 'Verify' }, src.title)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    } else start({ ...draft, text }, name.current)
  }
  const fileInput = (asInput: boolean) => (
    <label className="upload">
      <span>
        {asInput ? <FileUp /> : <BookOpen />}
        {asInput ? 'Open a document to verify' : 'Attach supporting evidence'}
      </span>
      <Plus />
      <input
        aria-label={asInput ? 'Open document' : 'Attach reference'}
        type="file"
        disabled={loading}
        accept=".pdf,.txt,.md,.csv,.docx"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) add(readFile(f), asInput)
          e.target.value = ''
        }}
      />
    </label>
  )
  return (
    <>
      <div
        className="composer"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (e.dataTransfer.files[0]) add(readFile(e.dataTransfer.files[0]), !draft.text && verify)
        }}
      >
        <textarea
          id="prompt"
          aria-label={verify ? 'Text to verify' : 'Research question'}
          autoFocus={autoFocus}
          ref={field}
          placeholder={
            verify ? 'Paste a claim, article, or URL to verify…' : 'Ask a question or explore a topic…'
          }
          maxLength={70000}
          readOnly={!!busy}
          value={draft.text}
          onChange={(e) => {
            name.current = ''
            update({ text: e.target.value, inputUrl: undefined })
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              run()
            }
          }}
        />
        {!!draft.attachments.length && (
          <div className="chips">
            {draft.attachments.map((s, i) => (
              <button
                key={i}
                onClick={() => update({ attachments: draft.attachments.filter((_, j) => i !== j) })}
              >
                <FileText />
                {s.title.slice(0, 26)}
                <X />
              </button>
            ))}
          </div>
        )}
        <div className="spread tools">
          <div className="segment">
            {(['Verify', 'Discover'] as Mode[]).map((mode) => (
              <button
                disabled={!!busy}
                key={mode}
                aria-pressed={draft.mode === mode}
                onClick={() => {
                  update({ mode })
                  field.current?.focus()
                }}
              >
                <Kind mode={mode} />
                {mode}
              </button>
            ))}
          </div>
          <div className="actions">
            <button
              className="icon"
              aria-label="Attach file or source"
              title="Attach file or source"
              disabled={loading || !!busy}
              onClick={() => {
                setError('')
                setAttach(true)
              }}
            >
              <Paperclip />
            </button>
            <button
              disabled={!!busy}
              className="web"
              aria-pressed={draft.web}
              aria-label="Search the web"
              title={
                draft.web
                  ? 'Web search on · ' + search + ' receives search terms'
                  : 'Web search off · local and attached sources only'
              }
              onClick={() => update({ web: !draft.web })}
            >
              <Globe2 />
              <span>Web</span>
            </button>
            <button
              className="go"
              aria-label={busy ? 'Stop research' : 'Start research'}
              disabled={loading}
              onClick={busy ? stop : run}
            >
              {busy ? (
                <Square fill="currentColor" size={14} />
              ) : loading ? (
                <LoaderCircle className="spin" />
              ) : (
                <ArrowUp />
              )}
            </button>
          </div>
        </div>
        {!busy && !error && draft.web && draft.text.trim() && (
          <small className="disclosure">
            {search} receives{' '}
            {verify ? 'search terms from up to three sentences' : 'terms from your question'}. Turn off
            Web for private text.
          </small>
        )}
        {((error && !attach) || busy) && (
          <div role="status" className={busy ? 'progress' : 'error'}>
            {busy && <LoaderCircle className="spin" />}
            {busy || error}
          </div>
        )}
      </div>
      {attach && (
        <Modal title="Add material" close={() => setAttach(false)}>
          <p>PDF, Word, Markdown, text or CSV · Up to 8 MB</p>
          {fileInput(true)}
          {fileInput(false)}
          <label className="field">
            Reference URL
            <input
              placeholder="https://…"
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && link) add(readUrl(link))
              }}
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button disabled={!link || loading} className="primary" onClick={() => add(readUrl(link))}>
            <Link2 />
            {loading ? 'Reading…' : 'Add source'}
          </button>
        </Modal>
      )}
    </>
  )
}
