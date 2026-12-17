import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { DocsMenu } from './DocsMenu'
import type { DocMeta } from './docStore'

afterEach(cleanup)

const now = Date.now()
const docs: DocMeta[] = [
  { id: 'a', title: 'Meeting notes', updatedAt: now },
  { id: 'b', title: 'Release checklist', updatedAt: now - 2 * 3_600_000 },
  { id: 'c', title: 'Trip packing list', updatedAt: now - 30 * 60_000 },
]

const trigger = () => screen.getByRole('button', { name: /^Documents:/ })
const popup = () => screen.queryByRole('dialog', { name: 'Your documents' })

describe('DocsMenu', () => {
  test('the button shows the open doc and opens a list of all docs', () => {
    render(<DocsMenu docs={docs} currentId="b" onOpen={() => {}} />)
    expect(trigger().textContent).toContain('Release checklist')
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(popup()).toBeNull()

    fireEvent.click(trigger())
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    const list = within(popup()!)
    expect(list.getByText('3 docs')).toBeTruthy()
    const items = list.getAllByRole('button')
    expect(items.map((b) => b.querySelector('.docs-popup-item-title')!.textContent)).toEqual([
      'Meeting notes',
      'Release checklist',
      'Trip packing list',
    ])
    expect(items[1].getAttribute('aria-current')).toBe('true')
    expect(list.getByText('Edited just now')).toBeTruthy()
    expect(list.getByText('Saved in this browser only')).toBeTruthy()
    expect(document.activeElement).toBe(list.getByLabelText('Find a document'))
  })

  test('a new, unsaved doc shows as New document', () => {
    render(<DocsMenu docs={docs} currentId="zzz" onOpen={() => {}} />)
    expect(trigger().textContent).toContain('New document')
  })

  test('picking a doc opens it and closes the popup', () => {
    const onOpen = vi.fn()
    render(<DocsMenu docs={docs} currentId="a" onOpen={onOpen} />)
    fireEvent.click(trigger())
    fireEvent.click(within(popup()!).getByText('Trip packing list'))
    expect(onOpen).toHaveBeenCalledWith('c')
    expect(popup()).toBeNull()
    expect(document.activeElement).toBe(trigger())
  })

  test('search filters by title, Enter opens the first match, and no match says so', () => {
    const onOpen = vi.fn()
    render(<DocsMenu docs={docs} currentId="a" onOpen={onOpen} />)
    fireEvent.click(trigger())
    const search = within(popup()!).getByLabelText('Find a document')
    fireEvent.change(search, { target: { value: 'LIST' } })
    expect(within(popup()!).getAllByRole('button').map((b) => b.textContent)).toEqual([
      expect.stringContaining('Release checklist'),
      expect.stringContaining('Trip packing list'),
    ])
    fireEvent.change(search, { target: { value: 'nothing here' } })
    expect(within(popup()!).getByText('No document matches “nothing here”')).toBeTruthy()
    fireEvent.change(search, { target: { value: 'trip' } })
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onOpen).toHaveBeenCalledWith('c')
  })

  test('arrow keys move through the list', () => {
    render(<DocsMenu docs={docs} currentId="a" onOpen={() => {}} />)
    fireEvent.click(trigger())
    const search = within(popup()!).getByLabelText('Find a document')
    const items = within(popup()!).getAllByRole('button')
    fireEvent.keyDown(search, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[0])
    fireEvent.keyDown(items[0], { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[1])
    fireEvent.keyDown(items[1], { key: 'ArrowUp' })
    fireEvent.keyDown(items[0], { key: 'ArrowUp' })
    expect(document.activeElement).toBe(search)
  })

  test('Esc and a click outside close it', () => {
    render(
      <div>
        <p>outside</p>
        <DocsMenu docs={docs} currentId="a" onOpen={() => {}} />
      </div>,
    )
    fireEvent.click(trigger())
    fireEvent.keyDown(within(popup()!).getByLabelText('Find a document'), { key: 'Escape' })
    expect(popup()).toBeNull()
    expect(document.activeElement).toBe(trigger())

    fireEvent.click(trigger())
    expect(popup()).not.toBeNull()
    fireEvent.mouseDown(screen.getByText('outside'))
    expect(popup()).toBeNull()
  })

  test('with no saved docs the popup says so', () => {
    render(<DocsMenu docs={[]} currentId="new" onOpen={() => {}} />)
    fireEvent.click(trigger())
    const list = within(popup()!)
    expect(list.getByText('0 docs')).toBeTruthy()
    expect(list.getByText('No saved documents yet')).toBeTruthy()
    expect(list.queryByLabelText('Find a document')).toBeNull()
  })
})
