import { useRef, useEffect, type ReactNode } from 'react'
import { BadgeCheck, Compass, X, Ellipsis, Star, Radio, ChevronRight, Search } from 'lucide-react'
import type { RecordEntry, Mode } from '../core/types'
export type Pop =
  | 'Search'
  | 'Settings'
  | 'Help'
  | 'New collection'
  | 'Rename collection'
  | 'Add reference'
  | 'Edit research'
  | 'Export'
  | 'Delete'
  | 'Delete collection'
  | 'Profile'
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className="spread">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Kind({ mode }: { mode: Mode }) {
  return mode === 'Verify' ? <BadgeCheck /> : <Compass />
}
export function Filter({ value, set }: { value: string; set: (s: string) => void }) {
  return (
    <label className="filter">
      <Search />
      <input
        type="search"
        placeholder="Search research and sources"
        autoComplete="off"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
export function List({
  items,
  open,
  options,
}: {
  items: RecordEntry[]
  open: (d: RecordEntry) => void
  options?: (d: RecordEntry) => void
}) {
  return (
    <div className="list">
      {items.map((d) => (
        <div className="row" key={d.id}>
          <button className="item" onClick={() => open(d)}>
            <span className={'tile ' + d.request.mode}>
              <Kind mode={d.request.mode} />
            </span>
            <span className="item-name">
              <span>{d.title}</span>
              {d.star && <Star size={14} fill="currentColor" />}
              {d.watch && <Radio size={15} />}
            </span>
            <span className="kind">{d.request.mode}</span>
            <span className="info">
              {d.created
                ? new Date(d.created).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                : d.request.mode === 'Verify'
                  ? d.items.length + ' claims'
                  : d.sources.length + (d.sources.length === 1 ? ' source' : ' sources')}
            </span>
          </button>
          {options ? (
            <button
              className="icon subtle"
              aria-label={'Options for ' + d.title}
              onClick={() => options(d)}
            >
              <Ellipsis />
            </button>
          ) : (
            <ChevronRight size={15} />
          )}
        </div>
      ))}
    </div>
  )
}
