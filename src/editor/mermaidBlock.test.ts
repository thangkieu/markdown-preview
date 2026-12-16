import { afterEach, describe, expect, test, vi } from 'vitest'
import { waitFor } from '@testing-library/react'
import { Editor } from '@tiptap/core'

vi.mock('./mermaid', () => ({
  renderMermaid: vi.fn(async (code: string) =>
    code.includes('-->') && !code.includes(' -> ')
      ? { svg: '<svg data-test="diagram"></svg>' }
      : { error: 'Parse error on line 3:' },
  ),
}))

const { extensions } = await import('./extensions')
const { renderMermaid } = await import('./mermaid')

const good = ['```mermaid', 'flowchart TD', '  A[Paste text] --> B[Render]', '```'].join('\n')
const bad = ['```mermaid', 'flowchart TD', '  A --> B', '  B -> C', '```'].join('\n')

let editor: Editor | null = null
function mount(content: string) {
  const element = document.createElement('div')
  document.body.appendChild(element)
  editor = new Editor({ element, extensions, content, contentType: 'markdown' })
  return element
}
afterEach(() => {
  editor?.destroy()
  editor = null
  document.body.replaceChildren()
  vi.mocked(renderMermaid).mockClear()
})

describe('mermaid code blocks', () => {
  test('draw the diagram, hide the source, and keep the fence in markdown', async () => {
    const root = mount(good)
    const block = root.querySelector('.mermaid-block')!
    expect(block).not.toBeNull()
    await waitFor(() => expect(block.querySelector('svg[data-test="diagram"]')).not.toBeNull())
    expect(block.classList.contains('is-editing')).toBe(false)
    expect(block.classList.contains('has-error')).toBe(false)
    expect(block.querySelector('.mermaid-toggle')!.textContent).toBe('Edit')
    expect(renderMermaid).toHaveBeenCalledWith('flowchart TD\n  A[Paste text] --> B[Render]')
    const md = editor!.getMarkdown()
    expect(md).toContain('```mermaid')
    expect(md).toContain('A[Paste text] --> B[Render]')
  })

  test('Edit opens the source and Done closes it', async () => {
    const root = mount(good)
    const block = root.querySelector('.mermaid-block')!
    const toggle = block.querySelector<HTMLButtonElement>('.mermaid-toggle')!
    toggle.click()
    expect(block.classList.contains('is-editing')).toBe(true)
    expect(toggle.textContent).toBe('Done')
    toggle.click()
    expect(block.classList.contains('is-editing')).toBe(false)
    expect(toggle.textContent).toBe('Edit')
  })

  test('a mistake keeps the source and shows the error', async () => {
    const root = mount(bad)
    const block = root.querySelector('.mermaid-block')!
    await waitFor(() => expect(block.classList.contains('has-error')).toBe(true))
    expect(block.querySelector('.mermaid-error')!.textContent).toContain("Couldn't draw this diagram.")
    expect(block.querySelector('.mermaid-error')!.textContent).toContain('Parse error on line 3:')
    expect(block.querySelector('.mermaid-source code')!.textContent).toContain('B -> C')
  })

  test('changing the source draws the diagram again', async () => {
    const root = mount(bad)
    const block = root.querySelector('.mermaid-block')!
    await waitFor(() => expect(block.classList.contains('has-error')).toBe(true))
    const code = block.querySelector('.mermaid-source code')!
    const from = editor!.view.posAtDOM(code, 0)
    const text = editor!.state.doc.textBetween(from, from + code.textContent!.length)
    const at = from + text.indexOf(' -> ')
    editor!.chain().insertContentAt({ from: at, to: at + 4 }, ' --> ').run()
    await waitFor(() => expect(block.classList.contains('has-error')).toBe(false), { timeout: 2000 })
    expect(block.querySelector('svg[data-test="diagram"]')).not.toBeNull()
  })

  test('other code blocks stay plain <pre><code>', () => {
    const root = mount(['```js', 'const a = 1', '```'].join('\n'))
    expect(root.querySelector('.mermaid-block')).toBeNull()
    const code = root.querySelector('pre > code.language-js')
    expect(code?.textContent).toBe('const a = 1')
    expect(renderMermaid).not.toHaveBeenCalled()
  })
})
