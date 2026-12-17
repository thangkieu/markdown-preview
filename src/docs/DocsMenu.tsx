import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import type { DocMeta } from './docStore'
import { editedLabel } from './editedLabel'

interface Props {
  docs: DocMeta[]
  currentId: string
  onOpen: (id: string) => void
}

const stroke = { stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Top-bar button showing the open doc; opens a popup listing saved docs, newest first. */
export function DocsMenu({ docs, currentId, onOpen }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const popupId = useId()

  const current = docs.find((d) => d.id === currentId)
  const q = query.trim().toLowerCase()
  const shown = q ? docs.filter((d) => d.title.toLowerCase().includes(q)) : docs

  const close = (refocus = true) => {
    setOpen(false)
    setQuery('')
    if (refocus) triggerRef.current?.focus()
  }

  // Focus the search box (or the current doc) when the popup opens.
  useEffect(() => {
    if (!open) return
    if (searchRef.current) searchRef.current.focus()
    else listRef.current?.querySelector<HTMLButtonElement>('[aria-current="true"], button')?.focus()
  }, [open])

  // Close on a click outside.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent | MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  const items = () => Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])

  const onPopupKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const list = items()
    if (list.length === 0) return
    e.preventDefault()
    const at = list.indexOf(document.activeElement as HTMLButtonElement)
    if (at === -1) {
      list[e.key === 'ArrowDown' ? 0 : list.length - 1].focus()
    } else if (e.key === 'ArrowUp' && at === 0 && searchRef.current) {
      searchRef.current.focus()
    } else {
      const next = e.key === 'ArrowDown' ? Math.min(at + 1, list.length - 1) : Math.max(at - 1, 0)
      list[next].focus()
    }
  }

  const pick = (id: string) => {
    close()
    onOpen(id)
  }

  return (
    <div className="docs-menu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="docs-menu-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popupId : undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 2.5h5l3 3v8H4zM9 2.5v3h3" {...stroke} />
        </svg>
        <span className="visually-hidden">Documents: </span>
        <span className="docs-menu-title">{current?.title ?? 'New document'}</span>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m4 6 4 4 4-4" {...stroke} strokeWidth={1.8} />
        </svg>
      </button>

      {open && (
        <div id={popupId} className="docs-popup" role="dialog" aria-label="Your documents" onKeyDown={onPopupKeyDown}>
          <div className="docs-popup-head">
            <span className="docs-popup-heading">Your documents</span>
            <span className="docs-popup-count">{docs.length} {docs.length === 1 ? 'doc' : 'docs'}</span>
          </div>

          {docs.length === 0 ? (
            <div className="docs-popup-empty">
              <svg width="28" height="28" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M4 2.5h5l3 3v8H4zM9 2.5v3h3" {...stroke} strokeWidth={1.2} />
              </svg>
              <p className="docs-popup-empty-title">No saved documents yet</p>
              <p>Paste or type, and your doc saves here by itself.</p>
            </div>
          ) : (
            <>
              <label className="docs-popup-search">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.5" {...stroke} />
                  <path d="m10.5 10.5 3 3" {...stroke} />
                </svg>
                <input
                  ref={searchRef}
                  type="text"
                  aria-label="Find a document"
                  placeholder="Find a document"
                  autoComplete="off"
                  spellCheck={false}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && shown.length > 0) pick(shown[0].id)
                  }}
                />
              </label>
              <ul className="docs-popup-list" ref={listRef}>
                {shown.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      className="docs-popup-item"
                      aria-current={d.id === currentId ? 'true' : undefined}
                      onClick={() => pick(d.id)}
                    >
                      <span className="docs-popup-item-text">
                        <span className="docs-popup-item-title">{d.title}</span>
                        <span className="docs-popup-item-when">{editedLabel(d.updatedAt)}</span>
                      </span>
                      {d.id === currentId && (
                        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="m3.5 8.5 3 3 6-7" {...stroke} strokeWidth={2} />
                        </svg>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              {shown.length === 0 && <p className="docs-popup-nomatch">No document matches “{query.trim()}”</p>}
            </>
          )}

          <div className="docs-popup-foot">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" {...stroke} />
              <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" {...stroke} />
            </svg>
            Saved in this browser only
          </div>
        </div>
      )}
    </div>
  )
}
