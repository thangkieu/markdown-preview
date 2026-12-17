import 'fake-indexeddb/auto'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Editor } from '@tiptap/core'
import { MarkdownEditor } from '../editor/MarkdownEditor'
import { listDocs } from './docStore'

async function mount() {
  const utils = render(<MarkdownEditor />)
  const pm = await waitFor(() => {
    const el = utils.container.querySelector('.ProseMirror')
    expect(el).not.toBeNull()
    return el!
  })
  return { ...utils, editor: (pm as unknown as { editor: Editor }).editor }
}

// jsdom has no layout; ProseMirror's scrollIntoView (after focus) needs these.
beforeAll(() => {
  const rects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] })
  Range.prototype.getClientRects = rects as never
  Element.prototype.getClientRects = rects as never
  Range.prototype.getBoundingClientRect = (() => new DOMRect()) as never
})
afterEach(cleanup)

describe('documents', () => {
  test('autosaves, starts a new doc, switches back, and deletes', async () => {
    const { editor } = await mount()
    editor.commands.setContent('# Alpha\n\nfirst doc', { contentType: 'markdown' })
    await waitFor(async () => expect((await listDocs()).map((d) => d.title)).toEqual(['Alpha']), { timeout: 3000 })

    fireEvent.click(screen.getByText('New'))
    await waitFor(() => expect(editor.isEmpty).toBe(true))
    editor.commands.setContent('# Beta', { contentType: 'markdown' })
    await waitFor(async () => expect((await listDocs()).length).toBe(2), { timeout: 3000 })

    fireEvent.click(screen.getByRole('button', { name: /^Documents:/ }))
    const popup = await screen.findByRole('dialog', { name: 'Your documents' })
    fireEvent.click(within(popup).getByText('Alpha'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(editor.getMarkdown()).toContain('first doc'))

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    fireEvent.click(screen.getByLabelText('Delete document'))
    await waitFor(async () => expect((await listDocs()).map((d) => d.title)).toEqual(['Beta']), { timeout: 3000 })
    await waitFor(() => expect(editor.getMarkdown()).toContain('Beta'))
  })

  test('an empty new document is not saved', async () => {
    await mount()
    fireEvent.click(screen.getByText('New'))
    await new Promise((r) => setTimeout(r, 700))
    expect((await listDocs()).every((d) => d.title !== 'Untitled')).toBe(true)
  })
})
