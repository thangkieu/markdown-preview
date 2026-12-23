import { Extension } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { TABLE_RULE } from './looksLikeMarkdown'

/**
 * Turns a typed table into a real one: with a header line (`| a | b |`) in the
 * paragraph above, pressing Enter at the end of the rule line (`|---|---|`)
 * replaces both with a table and puts the cursor in its first body cell.
 */
export const TypedTable = Extension.create({
  name: 'typedTable',
  // Run before StarterKit's Enter, which would split the paragraph.
  priority: 1000,

  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const { state, view } = editor
        const { $from, empty } = state.selection
        const rule = $from.parent
        if (!empty || rule.type.name !== 'paragraph') return false
        if ($from.parentOffset !== rule.content.size || !TABLE_RULE.test(rule.textContent)) return false

        const container = $from.node(-1)
        const index = $from.index(-1)
        const header = index > 0 ? container.child(index - 1) : null
        if (header?.type.name !== 'paragraph' || !header.textContent.includes('|')) return false

        // The markdown parser decides whether the two lines really are a table
        // (matching column counts, escaped pipes, inline marks, alignment).
        const headerMd = editor.markdown!.serialize({ type: 'doc', content: [header.toJSON()] }).trim()
        const columns = rule.textContent.match(/-+/g)!.length
        const source = `${headerMd}\n${rule.textContent.trim()}\n${'| '.repeat(columns)}|`
        const blocks = editor.markdown!.parse(source).content ?? []
        if (blocks.length !== 1 || blocks[0].type !== 'table') return false

        const table = state.schema.nodeFromJSON(blocks[0])
        if (!container.canReplaceWith(index - 1, index + 1, table.type)) return false

        const start = $from.before() - header.nodeSize
        const tr = state.tr.replaceWith(start, $from.after(), table)
        // Into the table, past the header row, then into the first body cell.
        const firstBodyCell = start + 1 + table.child(0).nodeSize + 1
        tr.setSelection(TextSelection.near(tr.doc.resolve(firstBodyCell + 1)))
        view.dispatch(tr.scrollIntoView())
        return true
      },
    }
  },
})
