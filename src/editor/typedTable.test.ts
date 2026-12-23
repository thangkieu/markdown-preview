import { afterEach, describe, expect, test } from 'vitest'
import { Editor } from '@tiptap/core'
import type { JSONContent } from '@tiptap/core'
import { extensions } from './extensions'

let editor: Editor
afterEach(() => editor.destroy())

const p = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })

/** Opens the given blocks with the cursor at the end, and presses Enter. */
function enterAfter(...content: JSONContent[]) {
  editor = new Editor({ extensions, content: { type: 'doc', content } })
  editor.commands.focus('end')
  // A real key event: the keyboardShortcut command would drop the new cursor position.
  const event = new KeyboardEvent('keydown', { key: 'Enter' })
  editor.view.someProp('handleKeyDown', (handle) => handle(editor.view, event))
}

const types = () => editor.getJSON().content!.map((n) => n.type)

describe('typed table', () => {
  test('header line + rule line + Enter becomes a table, cursor in the first body cell', () => {
    enterAfter(p('Intro'), p('| a | b |'), p('|---|:-:|'))
    expect(types().slice(0, 2)).toEqual(['paragraph', 'table'])
    editor.commands.insertContent('x')
    expect(editor.getMarkdown()).toMatch(/\| a\s+\| b\s+\|\n\| -+ \| :-+: \|\n\| x\s+\|\s+\|/)
  })

  test('keeps inline marks in the header', () => {
    enterAfter(
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: '| ' },
          { type: 'text', text: 'a', marks: [{ type: 'bold' }] },
          { type: 'text', text: ' | b |' },
        ],
      },
      p('|-|-|'),
    )
    expect(editor.getHTML()).toContain('<strong>a</strong>')
    expect(types()).toContain('table')
  })

  test.each([
    ['column counts differ', [p('| a | b |'), p('|---|')]],
    ['no header line above', [p('hello'), p('|---|---|')]],
    ['rule line comes first', [p('|---|---|')]],
    ['inside a code block', [{ type: 'codeBlock', content: [{ type: 'text', text: '| a | b |\n|---|---|' }] }]],
  ])('leaves text alone when %s', (_n, content) => {
    enterAfter(...content)
    expect(types()).not.toContain('table')
    expect(editor.getText()).toContain('|---|')
  })
})
