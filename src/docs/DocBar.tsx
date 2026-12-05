import type { DocMeta } from './docStore'

interface Props {
  docs: DocMeta[]
  currentId: string
  onOpen: (id: string) => void
  onNew: () => void
  onDelete: () => void
}

/** Slim top bar: pick a saved document, start a new one, or delete the current one. */
export function DocBar({ docs, currentId, onOpen, onNew, onDelete }: Props) {
  const saved = docs.some((d) => d.id === currentId)
  const confirmDelete = () => {
    if (window.confirm('Delete this document? This cannot be undone.')) onDelete()
  }
  return (
    <header className="doc-bar">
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
      <button type="button" onClick={onNew}>New</button>
      <button type="button" onClick={confirmDelete} disabled={!saved} aria-label="Delete document">
        Delete
      </button>
    </header>
  )
}
