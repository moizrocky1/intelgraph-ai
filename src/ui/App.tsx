import { useState, useEffect, useRef } from 'react'
import {
  ArrowRight,
  PanelLeft,
  Menu,
  House,
  Search,
  LibraryBig,
  Plus,
  Folder,
  Settings,
  Radio,
  Star,
  Ellipsis,
  ChevronRight,
  CircleHelp,
  Trash2,
  Download,
  FileText,
  Check,
  Layers3,
  FileJson,
  Printer,
} from 'lucide-react'
import { createEntry, examples, changes, type Library } from '../application/library'
import { research, readUrl } from '../adapters/browser'
import { download } from '../adapters/export'
import type { RequestData, RecordEntry } from '../core/types'
import { Composer } from './Composer'
import { Review } from './Review'
import { List, Filter, Modal, type Pop } from './Common'
const defaults = ['Technology', 'Market research', 'Sustainability']
const colors = ['#5e8ed4', '#d58e54', '#5a9c87', '#9c78bc', '#c9788a']
const blank = (model: boolean, web: boolean): RequestData => ({
  text: '',
  model,
  web,
  mode: 'Verify',
  attachments: [],
})
const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
function useSetting<T>(key: string, fallback: T): [T, (v: T) => void] {
  const [value, set] = useState<T>(
    () => JSON.parse(localStorage.getItem('ig-' + key) || 'null') ?? fallback,
  )
  return [
    value,
    (v) => {
      localStorage.setItem('ig-' + key, JSON.stringify(v))
      set(v)
    },
  ]
}
export function App({ store }: { store: Library }) {
  const [docs, setDocs] = useState<RecordEntry[]>([]),
    [samples, setSamples] = useState<RecordEntry[]>([])
  const [folders, setFolders] = useSetting('folders', defaults),
    [name, setName] = useSetting<string>('name', import.meta.env.VITE_PROFILE_NAME || 'Local user')
  const [web, setWeb] = useSetting('web', true),
    [model, setModel] = useSetting('model', true)
  const [status, setStatus] = useState<{ model: string | null; search: string }>({
    model: null,
    search: 'Wikipedia',
  })
  const [page, setPage] = useState('Home'),
    [folder, setFolder] = useState(''),
    [current, setCurrent] = useState(''),
    [modal, show] = useState<Pop | null>(null)
  const [draft, setDraft] = useState(blank(model, web)),
    [serial, reset] = useState(0)
  const [busy, setBusy] = useState(''),
    [toast, setToast] = useState(''),
    [query, setQuery] = useState(''),
    [mode, setMode] = useState('All')
  const [collapsed, collapse] = useSetting('collapsed', false),
    [mobile, setMobile] = useState(false)
  const [target, targetDoc] = useState<RecordEntry | null>(null),
    [value, setValue] = useState(''),
    [location, setLocation] = useState('')
  const task = useRef<AbortController | null>(null),
    timer = useRef(0)
  const notify = (text: string) => {
    setToast(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 4500)
  }
  const all = [...docs, ...samples.filter((s) => !docs.some((d) => d.id === s.id))]
  const active = all.find((d) => d.id === current)
  const home = page === 'Home' && !active
  const recent = docs.slice(0, 5)
  const close = () => {
    show(null)
    setQuery('')
  }
  const stop = () => {
    task.current?.abort()
    task.current = null
    setBusy('')
  }
  function go(next: string, f = '') {
    stop()
    setCurrent('')
    setPage(next)
    setFolder(f)
    setMobile(false)
    close()
    setMode('All')
    window.scrollTo(0, 0)
  }
  function startNew(req = blank(model, web)) {
    go('Home')
    setDraft(req)
    reset((n) => n + 1)
    requestAnimationFrame(() => document.getElementById('prompt')?.focus())
  }
  function open(d: RecordEntry) {
    stop()
    setCurrent(d.id)
    close()
    setMobile(false)
    window.scrollTo(0, 0)
  }
  const options = (d: RecordEntry) => {
    targetDoc(d)
    setValue(d.title)
    setLocation(d.folder)
    show('Edit research')
  }
  const save = async (d: RecordEntry) => {
    try {
      const doc = d.created ? d : { ...d, created: Date.now() }
      await store.save(doc)
      setDocs((old) =>
        [doc, ...old.filter((x) => x.id !== doc.id)].sort((a, b) => b.created - a.created),
      )
      return true
    } catch (e) {
      notify(message(e))
      return false
    }
  }
  async function run(req: RequestData, title?: string, old?: RecordEntry, auto = false) {
    if (task.current && auto) return
    if (task.current) stop()
    const controller = new AbortController()
    task.current = controller
    const { signal } = controller
    if (!auto)
      setBusy(req.web ? 'Searching sources and checking evidence…' : 'Reviewing local evidence…')
    try {
      const input = { ...req, model: req.model && !!status.model }
      if (old)
        input.attachments = await Promise.all(req.attachments.map((s) => (s.url ? readUrl(s.url) : s)))
      if (signal.aborted) return
      const result = await research(input, signal)
      if (req.model && !status.model)
        result.warnings.push('Local AI is offline. This report uses reference checks only.')
      if (signal.aborted) return
      if (
        old &&
        result.warnings.some(
          (w) =>
            w.startsWith('Some live') ||
            w.startsWith('Live search unavailable') ||
            w.startsWith('Model unavailable') ||
            (w.startsWith('No live results') &&
              old.sources.some((s) => s.id.startsWith('wiki') || s.id.startsWith('web'))),
        )
      ) {
        if (!auto) notify('Recheck incomplete. Prior results retained.')
        return
      }
      let entry = createEntry(req, result, title || '', crypto.randomUUID(), Date.now())
      if (old) {
        const diff = changes(old, result)
        entry = {
          ...old,
          ...result,
          request: { ...req, attachments: input.attachments },
          checked: Date.now(),
          change: diff || old.change,
          previous: diff
            ? {
                items: old.items,
                sources: old.sources,
                gaps: old.gaps,
                warnings: old.warnings,
                engine: old.engine,
              }
            : old.previous,
        }
        if (!auto || diff)
          notify(diff ? 'Evidence changed · ' + entry.title : 'Rechecked · No source changes')
      }
      if (!(await save(entry))) return
      if (!auto && !signal.aborted) {
        if (!old) {
          setDraft(blank(model, web))
          reset((n) => n + 1)
        }
        open(entry)
      }
    } catch (e) {
      if (!signal.aborted && !auto) notify(message(e))
    } finally {
      if (task.current === controller) {
        task.current = null
        setBusy('')
      }
    }
  }
  useEffect(() => {
    store
      .all()
      .then((list) => setDocs(list.sort((a, b) => b.created - a.created)))
      .catch((e) => notify(message(e)))
    examples().then(setSamples)
    const ping = () =>
      fetch('/api/status')
        .then((r) => r.json())
        .then(setStatus)
        .catch(() => {})
    ping()
    const t = setInterval(ping, 60000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setQuery('')
        show('Search')
      }
      if (e.key === 'Escape') setMobile(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
  const attempted = useRef<Record<string, number>>({})
  useEffect(() => {
    const check = () => {
      if (task.current || document.hidden || modal || active) return
      const next = docs.find(
        (d) =>
          d.watch &&
          (d.request.web || d.request.attachments.some((a) => a.url)) &&
          Date.now() - Math.max(d.checked || d.created, attempted.current[d.id] || 0) > 86400000,
      )
      if (next) {
        attempted.current[next.id] = Date.now()
        run(next.request, next.title, next, true)
      }
    }
    const id = setInterval(check, 30000)
    return () => clearInterval(id)
  }, [docs, modal, current, status.model])
  function filtered(entries: RecordEntry[], search = false) {
    return entries.filter((d) => {
      if (!search && mode !== 'All' && d.request.mode !== mode) return false
      const q = query.toLowerCase().trim()
      return (
        !q ||
        [d.title, d.request.text, ...d.sources.flatMap((s) => [s.origin, s.title, s.note])].some((v) =>
          v.toLowerCase().includes(q),
        )
      )
    })
  }
  function changeFolder(remove = false) {
    const next = value.trim()
    if (!remove && (!next || (folders.includes(next) && next !== folder))) {
      notify('Choose a unique collection name.')
      return
    }
    if (modal === 'New collection') setFolders([...folders, next])
    else {
      setFolders(
        remove ? folders.filter((f) => f !== folder) : folders.map((f) => (f === folder ? next : f)),
      )
      docs.filter((d) => d.folder === folder).forEach((d) => save({ ...d, folder: remove ? '' : next }))
    }
    go(remove ? 'Library' : 'Collection', remove ? '' : next)
  }
  function openModal(p: Pop, v = '') {
    setValue(v)
    setQuery('')
    show(p)
  }
  const nav = [
    ['Home', House],
    ['Search', Search],
    ['Library', LibraryBig],
    ['Starred', Star],
    ['Watchlist', Radio],
  ] as const
  const folderItems =
    page === 'Collection'
      ? docs.filter((d) => d.folder === folder)
      : page === 'Starred'
        ? docs.filter((d) => d.star)
        : page === 'Watchlist'
          ? docs.filter((d) => d.watch)
          : all
  const shown = filtered(folderItems)
  const match = filtered(all, true)
  const first = recent.length ? recent : all
  const menu = (
    <>
      <div className="brand">
        <button onClick={() => go('Home')}>
          <img src="/mark.svg" alt="" />
          IntelGraph
        </button>
        <button
          className="icon"
          aria-label="Collapse sidebar"
          onClick={() => {
            if (mobile) setMobile(false)
            else collapse(true)
          }}
        >
          <PanelLeft />
        </button>
      </div>
      <button className="new" onClick={() => startNew()}>
        <Plus /> New research
      </button>
      <nav>
        {nav.map(([label, Icon]) => (
          <button
            key={label}
            className={page === label && !active ? 'active' : ''}
            onClick={() => (label === 'Search' ? openModal('Search') : go(label))}
          >
            <Icon />
            {label}
            {label === 'Search' && <kbd aria-hidden="true">⌘ K</kbd>}
            {label === 'Watchlist' && docs.some((d) => d.watch && d.change) && <i className="dot" />}
          </button>
        ))}
      </nav>
      <div className="collections">
        <div className="spread">
          <span>Collections</span>
          <button
            className="icon"
            aria-label="New collection"
            onClick={() => openModal('New collection')}
          >
            <Plus />
          </button>
        </div>
        {folders.map((f, i) => (
          <button
            key={f}
            className={f === folder && !active ? 'active' : ''}
            onClick={() => go('Collection', f)}
          >
            <Folder
              style={{ color: colors[i % colors.length], fill: colors[i % colors.length] + '20' }}
            />
            <span>{f}</span>
          </button>
        ))}
      </div>
      <div className="bottom">
        <button onClick={() => openModal('Help')}>
          <CircleHelp />
          Help & shortcuts
        </button>
        <button onClick={() => openModal('Settings')}>
          <Settings />
          Settings
        </button>
        <button className="profile" onClick={() => openModal('Profile', name)}>
          <span className="avatar">
            {name
              .split(/\s+/)
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </span>
          <span>
            {name}
            <small>Personal workspace</small>
          </span>
          <ChevronRight />
        </button>
      </div>
    </>
  )
  return (
    <div
      className={
        'shell ' + (collapsed ? 'collapsed ' : '') + (mobile ? 'mobile ' : '') + (home ? 'home' : '')
      }
    >
      {mobile && (
        <button className="shade" aria-label="Close navigation" onClick={() => setMobile(false)} />
      )}
      <aside className="sidebar">{menu}</aside>
      <main>
        <button
          className="icon expand"
          aria-label="Open sidebar"
          onClick={() => {
            if (innerWidth <= 850) setMobile(true)
            else collapse(false)
          }}
        >
          {collapsed ? <PanelLeft /> : <Menu />}
        </button>
        {active ? (
          <Review
            key={active.id}
            d={active}
            docs={all}
            save={save}
            back={() => {
              stop()
              setCurrent('')
              window.scrollTo(0, 0)
            }}
            edit={(challenge, claim) =>
              startNew(
                challenge
                  ? {
                      ...blank(model, web),
                      mode: 'Discover',
                      text:
                        'What evidence challenges this conclusion? ' +
                        (claim || active.request.text).slice(0, 500),
                      attachments: active.request.attachments,
                    }
                  : active.request,
              )
            }
            rerun={() => run({ ...active.request, model }, active.title, active)}
            open={open}
            options={() => options(active)}
            exp={() => {
              targetDoc(active)
              show('Export')
            }}
            notify={notify}
            busy={busy}
            stop={stop}
          />
        ) : home ? (
          <>
            <div className="hero">
              <div className="landscape" />
              <div className="center">
                <h1>What are you researching?</h1>
                <Composer
                  key={serial}
                  draft={draft}
                  onChange={setDraft}
                  start={run}
                  busy={busy}
                  stop={stop}
                  search={status.search}
                  autoFocus={serial > 0}
                />
              </div>
            </div>
            <section className="history center">
              <div className="spread">
                <h2>{recent.length ? 'Recent research' : 'Explore examples'}</h2>
                <button className="link" onClick={() => go('Library')}>
                  {recent.length ? 'View all' : 'View library'}
                  <ArrowRight />
                </button>
              </div>
              <List items={first} open={open} options={options} />
            </section>
          </>
        ) : (
          <div className="page collection">
            <div className="spread">
              <h1>{folder || page}</h1>
              {folder ? (
                <button
                  className="icon"
                  aria-label="Manage collection"
                  onClick={() => openModal('Rename collection', folder)}
                >
                  <Ellipsis />
                </button>
              ) : (
                <button className="outline" onClick={() => startNew()}>
                  <Plus />
                  New
                </button>
              )}
            </div>
            <p>
              {page === 'Watchlist'
                ? 'Live searches and linked references refresh daily while this workspace is open. Local snapshots are available for manual review.'
                : page === 'Library'
                  ? 'Your saved research and curated examples on this device.'
                  : page === 'Starred'
                    ? 'Quick access to research you’ve starred.'
                    : 'Saved reports in this collection.'}
            </p>
            <div className="spread toolsList">
              <Filter value={query} set={setQuery} />
              <select aria-label="Research type" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option>All</option>
                <option>Verify</option>
                <option>Discover</option>
              </select>
            </div>
            {shown.length ? (
              <List items={shown} open={open} options={options} />
            ) : (
              <div className="empty">
                <Layers3 />
                <h3>{folderItems.length ? 'No matches' : 'No research here yet'}</h3>
                <p>
                  {folderItems.length
                    ? 'Try a different search or filter.'
                    : folder
                      ? 'Use the options beside a report to move it here.'
                      : page === 'Watchlist'
                        ? 'Use the watch icon on a report to track changes.'
                        : 'Star a report to keep it here.'}
                </p>
                <button className="outline" onClick={() => go('Library')}>
                  Browse library
                </button>
              </div>
            )}
          </div>
        )}
      </main>
      {modal && (
        <Modal title={modal} close={close}>
          {modal === 'Search' && (
            <>
              <Filter value={query} set={setQuery} />
              {match.length ? (
                <List items={match} open={open} />
              ) : (
                <p>No matching reports or sources.</p>
              )}
            </>
          )}
          {modal === 'Settings' && (
            <>
              <p>Research runs on this device. Reports are stored in this browser.</p>
              <label className="setting">
                <span>
                  Web search<small>{status.search} receives search terms when Web is on.</small>
                </span>
                <input
                  type="checkbox"
                  checked={web}
                  onChange={() => {
                    setWeb(!web)
                    setDraft({ ...draft, web: !web })
                  }}
                />
              </label>
              <label className="setting">
                <span>
                  Local AI analysis
                  <small>
                    {status.model
                      ? 'Ollama · ' + status.model
                      : 'Ollama offline · using reference checks'}
                  </small>
                </span>
                <input
                  type="checkbox"
                  checked={model}
                  onChange={() => {
                    setModel(!model)
                    setDraft({ ...draft, model: !model })
                  }}
                />
              </label>
              <button className="primary" onClick={close}>
                Done
              </button>
            </>
          )}
          {modal === 'Help' && (
            <>
              <h3>Verify</h3>
              <p>
                Paste text or a public HTTPS article, or drop a document. Add references with the
                paperclip. Check each source before accepting an edit.
              </p>
              <h3>Discover</h3>
              <p>
                Enter a question to collect passages and identify research gaps. Web searches use terms
                from your question or up to three sentences. Local checks use a small curated library and
                your attachments.
              </p>
              <h3>Shortcuts</h3>
              <p>
                ⌘ K or Ctrl K to search · Enter to run · Shift Enter for a new line · Escape to close
              </p>
              <p>
                Examples use dated reference notes. Model findings and rule checks can be wrong. Always
                inspect original sources.
              </p>
              <div className="actions wrap">
                <a
                  href="https://github.com/moizrocky1/intelgraph-ai/blob/main/docs/GUIDE.md"
                  target="_blank"
                  rel="noreferrer"
                >
                  User guide
                </a>
                <a
                  href="https://github.com/moizrocky1/intelgraph-ai/issues/new?template=feature_request.yml"
                  target="_blank"
                  rel="noreferrer"
                >
                  Request a feature
                </a>
                <a
                  href="https://github.com/moizrocky1/intelgraph-ai/issues/new?template=bug_report.yml"
                  target="_blank"
                  rel="noreferrer"
                >
                  Report a problem
                </a>
              </div>
            </>
          )}
          {['Profile', 'New collection', 'Rename collection', 'Edit research'].includes(modal) && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!value.trim()) return
                if (modal === 'Profile') {
                  setName(value.trim())
                  close()
                } else if (modal === 'Edit research' && target) {
                  save({ ...target, title: value.trim(), folder: location })
                  close()
                } else changeFolder()
              }}
            >
              <label className="field">
                {modal === 'Profile'
                  ? 'Display name'
                  : modal === 'Edit research'
                    ? 'Title'
                    : 'Collection name'}
                <input
                  required
                  maxLength={modal === 'Edit research' ? 160 : 40}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
              </label>
              {modal === 'Edit research' && (
                <label className="field">
                  Collection
                  <select
                    aria-label="Collection"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  >
                    <option value="">No collection</option>
                    {folders.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="spread">
                <button className="primary" disabled={!value.trim()}>
                  <Check />
                  {modal === 'New collection' ? 'Create collection' : 'Save'}
                </button>
                {modal === 'Rename collection' && (
                  <button
                    type="button"
                    className="link danger"
                    onClick={() => show('Delete collection')}
                  >
                    Delete collection
                  </button>
                )}
              </div>
            </form>
          )}
          {target && modal === 'Edit research' && (
            <div className="options">
              <button
                onClick={() => {
                  save({ ...target, star: !target.star })
                  close()
                }}
              >
                <Star />
                {target.star ? 'Unstar' : 'Star research'}
              </button>
              <button
                onClick={() => {
                  save({ ...target, watch: !target.watch })
                  close()
                }}
              >
                <Radio />
                {target.watch ? 'Remove from watchlist' : 'Add to watchlist'}
              </button>
              <button onClick={() => show('Export')}>
                <Download />
                Export
              </button>
              {!!target.created && (
                <button className="danger" onClick={() => show('Delete')}>
                  <Trash2 />
                  {target.example ? 'Restore original example' : 'Delete research'}
                </button>
              )}
            </div>
          )}
          {modal === 'Delete' && target && (
            <>
              <p>
                {target.example
                  ? 'Restore the original example and remove your changes?'
                  : 'Permanently remove “' +
                    target.title +
                    '” and its saved evidence from this browser?'}
              </p>
              <button
                className="primary"
                onClick={async () => {
                  await store.remove(target.id)
                  setDocs(docs.filter((d) => d.id !== target.id))
                  if (current === target.id) setCurrent('')
                  close()
                }}
              >
                Confirm
              </button>
            </>
          )}
          {modal === 'Delete collection' && (
            <>
              <p>Remove this collection? Your reports will stay in the library.</p>
              <button className="primary" onClick={() => changeFolder(true)}>
                Remove collection
              </button>
            </>
          )}
          {modal === 'Export' && target && (
            <div className="options">
              <button
                onClick={() => {
                  download(target)
                  close()
                }}
              >
                <FileText />
                Markdown report
              </button>
              <button
                onClick={() => {
                  download(target, true)
                  close()
                }}
              >
                <FileJson />
                Full research data · JSON
              </button>
              {!!active && (
                <button
                  onClick={() => {
                    close()
                    setTimeout(() => window.print(), 150)
                  }}
                >
                  <Printer />
                  Print current view
                </button>
              )}
            </div>
          )}
        </Modal>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}
