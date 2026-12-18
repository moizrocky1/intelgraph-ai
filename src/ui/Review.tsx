import { useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Ellipsis,
  FilePenLine,
  Radio,
  RefreshCw,
  Star,
  Undo2,
  Link2,
  BookOpen,
  LoaderCircle,
  Scale,
} from 'lucide-react'
import { related, reviewText } from '../application/library'
import { statuses, type RecordEntry, type Source } from '../core/types'
import { Kind } from './Common'
export function Review({
  d,
  docs,
  save,
  back,
  edit,
  rerun,
  open,
  options,
  exp,
  notify,
  busy,
  stop,
}: {
  d: RecordEntry
  docs: RecordEntry[]
  save: (d: RecordEntry) => void
  back: () => void
  edit: (challenge: boolean, claim?: string) => void
  rerun: () => void
  open: (d: RecordEntry) => void
  options: () => void
  exp: () => void
  notify: (t: string) => void
  busy: string
  stop: () => void
}) {
  const verify = d.request.mode === 'Verify'
  const [tab, setTab] = useState(0),
    [index, setIndex] = useState(0),
    [writing, setWriting] = useState<string | null>(null)
  const active = d.items[index] || d.items[0]
  const visible = d.sources.filter((s) => active?.ids.includes(s.id))
  const keyCount = new Set(d.sources.map((s) => s.origin)).size
  const names = [verify ? 'Claims' : 'Findings', 'Sources', verify ? 'Draft' : 'Research gaps']
  const passage = (s: Source) => {
    const uses = d.items.flatMap((item, i) => (item.ids.includes(s.id) ? [i] : []))
    const others = docs.filter((doc) => doc.id !== d.id && related(doc, s))
    return (
      <article className="passage" key={s.id}>
        <div className="eyebrow">
          {s.origin}
          {s.date ? ' · ' + s.date : ''}
        </div>
        {s.url ? (
          <a href={s.url} target="_blank" rel="noreferrer">
            {s.title} <ArrowUpRight size={15} />
          </a>
        ) : (
          <strong>{s.title}</strong>
        )}
        <small>{s.locator}</small>
        <p>{s.note.slice(0, 580)}</p>
        {s.note.length > 580 && (
          <details>
            <summary>Full passage</summary>
            <p>{s.note.slice(580)}</p>
          </details>
        )}
        {tab === 1 && !!uses.length && (
          <section className="connections">
            <small>{verify ? 'Claims using this source' : 'Findings using this source'}</small>
            {uses.map((i) => (
              <button
                key={i}
                onClick={() => {
                  setIndex(i)
                  setTab(0)
                  setWriting(null)
                  window.setTimeout(
                    () => document.querySelector('.claim.selected')?.scrollIntoView({ block: 'center' }),
                    20,
                  )
                }}
              >
                <span className={'verdict ' + d.items[i].verdict}>{i + 1}</span>
                <span>{d.items[i].claim}</span>
                <ChevronRight />
              </button>
            ))}
          </section>
        )}
        {!!others.length && (
          <details>
            <summary>
              <Link2 /> Used in {others.length} other {others.length === 1 ? 'report' : 'reports'}
            </summary>
            {others.map((o) => (
              <button key={o.id} onClick={() => open(o)}>
                {o.title}
                <ChevronRight />
              </button>
            ))}
          </details>
        )}
      </article>
    )
  }
  return (
    <div className="review page">
      <div className="spread reviewTools">
        <button className="link" onClick={back}>
          <ArrowLeft /> Back
        </button>
        <div className="actions">
          <button
            className="icon"
            title="Star"
            aria-label="Star"
            aria-pressed={d.star}
            onClick={() => save({ ...d, star: !d.star })}
          >
            <Star fill={d.star ? 'currentColor' : 'none'} />
          </button>
          <button
            className="icon"
            title="Watch for changes"
            aria-label="Watch for changes"
            aria-pressed={d.watch}
            onClick={() => {
              save({ ...d, watch: !d.watch })
              notify(d.watch ? 'Removed from watchlist' : 'Added to watchlist')
            }}
          >
            <Radio />
          </button>
          <button className="icon" title="Options" aria-label="Options" onClick={options}>
            <Ellipsis />
          </button>
          <button className="primary" onClick={exp}>
            <Download />
            Export
          </button>
        </div>
      </div>
      <div className="eyebrow">
        <Kind mode={d.request.mode} />
        {d.request.mode} {d.example ? ' · Example' : ''}
      </div>
      <h1>{d.title}</h1>
      {d.request.inputUrl && (
        <a className="original" href={d.request.inputUrl} target="_blank" rel="noreferrer">
          Original article <ArrowUpRight />
        </a>
      )}
      <div className="metadata">
        {d.engine} · {d.sources.length} {d.sources.length === 1 ? 'source' : 'sources'} · {keyCount}{' '}
        {keyCount === 1 ? 'origin' : 'origins'}{' '}
        {d.checked ? ' · Checked ' + new Date(d.checked).toLocaleString() : ''}
      </div>
      <div className="actions wrap">
        <button className="outline" onClick={() => edit(false)}>
          <FilePenLine />
          Edit input
        </button>
        <button className="outline" onClick={busy ? stop : rerun}>
          {busy ? <LoaderCircle className="spin" /> : <RefreshCw />}
          {busy ? 'Stop' : 'Recheck'}
        </button>
        <button className="outline" onClick={() => edit(true, active?.claim)}>
          <Scale />
          Challenge
        </button>
      </div>
      {d.watch && (
        <p className="monitorInfo">
          {d.request.web || d.request.attachments.some((s) => s.url)
            ? 'Daily checks while the workspace is open'
            : 'Local snapshot · Manual checks only'}
        </p>
      )}
      {busy && <p role="status">{busy}</p>}
      {d.warnings.map((w) => (
        <p className="warning" key={w}>
          {w}
        </p>
      ))}
      {d.change && (
        <details className="warning">
          <summary>{d.change}</summary>
          {d.previous?.sources.map((s) => (
            <p key={s.id}>
              Previous · {s.title} — {s.note.slice(0, 400)}
            </p>
          ))}
          <button className="outline" onClick={() => save({ ...d, change: '' })}>
            Mark reviewed
          </button>
        </details>
      )}
      {!verify && d.request.text !== d.title && <p>{d.request.text}</p>}
      <div className="tabs">
        {names.map((n, i) => (
          <button key={n} aria-pressed={tab === i} onClick={() => setTab(i)}>
            {n}
            {i === 0 ? ' ' + d.items.length : i === 1 ? ' ' + d.sources.length : ''}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <div className="split">
          <section className="claims">
            {d.items.map((it, i) => (
              <div key={i}>
                <button
                  className={'claim ' + (index === i ? 'selected' : '')}
                  onClick={() => {
                    setIndex(i)
                    setWriting(null)
                  }}
                >
                  <span className="spread">
                    <span className={'verdict ' + it.verdict}>{statuses[it.verdict]}</span>
                    {d.edits[i] !== undefined ? (
                      <span className="link">
                        <Check /> Edited
                      </span>
                    ) : index === i ? (
                      <ChevronDown />
                    ) : (
                      <ChevronRight />
                    )}
                  </span>
                  <span>{d.edits[i] ?? it.claim}</span>
                </button>
                {index === i && (
                  <div className="assessment">
                    {d.edits[i] !== undefined && <small>Original · {it.claim}</small>}
                    <p>
                      {it.why.replace(/\[([a-z]+\d+)\]/gi, (tag, id) => {
                        const s = d.sources.find((s) => s.id === id)
                        return s ? '(' + s.title + ')' : tag
                      })}
                    </p>
                    {verify &&
                      (writing !== null ? (
                        <>
                          <textarea
                            aria-label="Revised wording"
                            value={writing}
                            onChange={(e) => setWriting(e.target.value)}
                          />
                          <div className="actions">
                            <button
                              className="primary"
                              onClick={() => {
                                save({ ...d, edits: { ...d.edits, [i]: writing } })
                                setWriting(null)
                              }}
                            >
                              Save edit
                            </button>
                            <button className="link" onClick={() => setWriting(null)}>
                              Cancel
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          {it.revision && d.edits[i] === undefined && (
                            <div className="revision">
                              <strong>Suggested wording</strong>
                              <p>{it.revision}</p>
                              <button
                                className="primary"
                                onClick={() => save({ ...d, edits: { ...d.edits, [i]: it.revision! } })}
                              >
                                <Check />
                                Apply edit
                              </button>
                            </div>
                          )}
                          <div className="actions">
                            <button
                              className="outline"
                              onClick={() => setWriting(d.edits[i] ?? it.claim)}
                            >
                              Edit wording
                            </button>
                            {d.edits[i] !== undefined && (
                              <button
                                className="link"
                                onClick={() => {
                                  const edits = { ...d.edits }
                                  delete edits[i]
                                  save({ ...d, edits })
                                }}
                              >
                                <Undo2 /> Undo
                              </button>
                            )}
                          </div>
                        </>
                      ))}
                    <div className="mobileSources">{visible.map(passage)}</div>
                  </div>
                )}
              </div>
            ))}
            {!active && <p>No findings yet. Attach a reference or try a more specific search.</p>}
          </section>
          <aside className="evidence">
            <h3>
              <BookOpen /> Evidence
            </h3>
            {visible.length ? visible.map(passage) : <p>No cited passage for this item.</p>}
          </aside>
        </div>
      )}
      {tab === 1 && (
        <div className="sources">
          {d.sources.map(passage)}
          {!d.sources.length && <p>No sources available.</p>}
        </div>
      )}
      {tab === 2 &&
        (verify ? (
          <>
            <button
              className="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(reviewText(d))
                  notify('Copied draft')
                } catch {
                  notify('Clipboard unavailable. Select the draft text to copy.')
                }
              }}
            >
              <Copy />
              Copy draft
            </button>
            <article className="draft">{reviewText(d)}</article>
          </>
        ) : d.gaps.length ? (
          d.gaps.map((g) => (
            <p className="passage" key={g}>
              {g}
            </p>
          ))
        ) : (
          <p>No additional questions returned.</p>
        ))}
    </div>
  )
}
