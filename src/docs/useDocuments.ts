import { useCallback, useEffect, useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import { deleteDoc, getDoc, listDocs, newDocId, putDoc, type DocMeta } from './docStore'

const LAST_KEY = 'markdown-preview:last-doc'
const SAVE_DELAY = 500

function readLast(): string | null {
  try { return localStorage.getItem(LAST_KEY) } catch { return null }
}
function writeLast(id: string) {
  try { localStorage.setItem(LAST_KEY, id) } catch { /* private mode etc. */ }
}

/** Autosaves the editor into IndexedDB and manages switching / creating / deleting docs. */
export function useDocuments(editor: Editor | null) {
  const [docs, setDocs] = useState<DocMeta[]>([])
  const [currentId, setCurrentId] = useState(newDocId)
  const [savedTick, setSavedTick] = useState(0) // bumps after each successful save
  const currentRef = useRef(currentId)
  const persisted = useRef(new Set<string>())
  const dirty = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const activate = (id: string) => {
    currentRef.current = id
    setCurrentId(id)
    writeLast(id)
  }

  const saveNow = useCallback(async () => {
    clearTimeout(timer.current)
    if (!editor || editor.isDestroyed || !dirty.current) return
    dirty.current = false
    const id = currentRef.current
    // A brand new doc is only stored once it has content.
    if (editor.isEmpty && !persisted.current.has(id)) return
    try {
      const meta = await putDoc(id, editor.getMarkdown())
      persisted.current.add(id)
      setSavedTick((t) => t + 1)
      setDocs((prev) => [meta, ...prev.filter((d) => d.id !== id)])
    } catch (err) {
      console.warn('could not save document', err)
      dirty.current = true
    }
  }, [editor])

  // Initial load: reopen the last document, if any.
  useEffect(() => {
    if (!editor) return
    let cancelled = false
    listDocs()
      .then(async (list) => {
        if (cancelled) return
        list.forEach((d) => persisted.current.add(d.id))
        setDocs(list)
        if (!editor.isEmpty || dirty.current) return // user already started typing
        const last = readLast()
        const target = list.find((d) => d.id === last) ?? list[0]
        const doc = target && (await getDoc(target.id))
        if (cancelled || !doc || !editor.isEmpty || dirty.current) return
        editor.commands.setContent(doc.markdown, { contentType: 'markdown', emitUpdate: false })
        activate(doc.id)
      })
      .catch((err) => console.warn('could not load documents', err))
    return () => { cancelled = true }
  }, [editor])

  // Debounced autosave on every edit; flush when the page is hidden or closed.
  useEffect(() => {
    if (!editor) return
    const onUpdate = () => {
      dirty.current = true
      clearTimeout(timer.current)
      timer.current = setTimeout(saveNow, SAVE_DELAY)
    }
    const flush = () => { void saveNow() }
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush() }
    editor.on('update', onUpdate)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      editor.off('update', onUpdate)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
      clearTimeout(timer.current)
    }
  }, [editor, saveNow])

  const openDoc = async (id: string) => {
    if (!editor || id === currentRef.current) return
    await saveNow()
    const doc = await getDoc(id)
    if (!doc) return
    editor.commands.setContent(doc.markdown, { contentType: 'markdown', emitUpdate: false })
    window.scrollTo(0, 0)
    activate(id)
  }

  const newDoc = async () => {
    if (!editor) return
    await saveNow()
    editor.commands.clearContent(false)
    window.scrollTo(0, 0)
    activate(newDocId())
    editor.commands.focus()
  }

  const removeDoc = async () => {
    if (!editor) return
    const id = currentRef.current
    clearTimeout(timer.current)
    dirty.current = false
    await deleteDoc(id)
    persisted.current.delete(id)
    const rest = docs.filter((d) => d.id !== id)
    setDocs(rest)
    const next = rest[0] && (await getDoc(rest[0].id))
    if (next) {
      editor.commands.setContent(next.markdown, { contentType: 'markdown', emitUpdate: false })
      activate(next.id)
    } else {
      editor.commands.clearContent(false)
      activate(newDocId())
    }
  }

  return { docs, currentId, savedTick, isSaved: persisted.current.has(currentId), openDoc, newDoc, removeDoc }
}
