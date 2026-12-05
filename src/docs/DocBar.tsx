import type { DocMeta } from './docStore'

interface Props {
  docs: DocMeta[]
  currentId: string
  onOpen: (id: string) => void
  onNew: () => void
  onDelete: () => void
}

const icon = { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true } as const
const stroke = { stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Slim top bar: app icon on the left; document picker, New and Delete on the right. */
export function DocBar({ docs, currentId, onOpen, onNew, onDelete }: Props) {
  const saved = docs.some((d) => d.id === currentId)
  const confirmDelete = () => {
    if (window.confirm('Delete this document? This cannot be undone.')) onDelete()
  }
  return (
    <header className="doc-bar">
      <img className="doc-bar-logo" src="/favicon.svg" alt="Markdown Preview" width="28" height="28" />
      <div className="doc-bar-actions">
        <select
          aria-label="Saved documents"
          value={currentId}
          onChange={(e) => onOpen(e.target.value)}
        >
          {!saved && <option value={currentId}>New document</option>}
          {docs.map((d) => (
            <option key={d.id} value={d.id}>{d.title}</option>
          ))}
        </select>
        <button type="button" onClick={onNew}>
          <svg {...icon}><path d="M8 3v10M3 8h10" {...stroke} /></svg>
          New
        </button>
        <button type="button" onClick={confirmDelete} disabled={!saved} aria-label="Delete document">
          <svg {...icon}>
            <path d="M2.5 4.5h11M6 4.5V3h4v1.5M4 4.5l.6 8.5h6.8l.6-8.5M6.8 7v3.5M9.2 7v3.5" {...stroke} />
          </svg>
          Delete
        </button>
      </div>
    </header>
  )
}
