import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import type { Node as PMNode } from '@tiptap/pm/model'
import type { EditorView, NodeView, ViewMutationRecord } from '@tiptap/pm/view'
import { renderMermaid } from './mermaid'

const RENDER_DELAY_MS = 250

export const isMermaid = (node: PMNode) =>
  node.type.name === 'codeBlock' &&
  String(node.attrs.language ?? '').trim().toLowerCase() === 'mermaid'

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
  const e = document.createElement(tag)
  if (className) e.className = className
  if (text) e.textContent = text
  return e
}

/** Same markup as the code block's own renderHTML: <pre><code class="language-x">. */
class PlainCodeBlockView implements NodeView {
  dom: HTMLElement
  contentDOM: HTMLElement
  private language: string | null

  constructor(node: PMNode) {
    this.language = node.attrs.language ?? null
    this.dom = el('pre')
    this.contentDOM = el('code', this.language ? `language-${this.language}` : undefined)
    this.dom.appendChild(this.contentDOM)
  }

  update(node: PMNode) {
    // A change of language redraws the block (and may turn it into a diagram).
    return node.type.name === 'codeBlock' && !isMermaid(node) && (node.attrs.language ?? null) === this.language
  }
}

const views = new WeakMap<Node, MermaidBlockView>()

/**
 * A ```mermaid block: shows the drawn diagram, with a slim bar (label + Edit).
 * Edit shows the source above a live preview; Done hides it again. If the
 * source has a mistake, the source stays on screen with the error message.
 * The document node is still a plain code block, so markdown copy and save
 * keep the ```mermaid fence.
 */
class MermaidBlockView implements NodeView {
  dom: HTMLElement
  contentDOM: HTMLElement
  private button: HTMLButtonElement
  private diagram: HTMLElement
  private errorBox: HTMLElement
  private text: string
  private editing: boolean
  private timer: ReturnType<typeof setTimeout> | undefined
  private token = 0
  private destroyed = false

  constructor(node: PMNode, private view: EditorView) {
    this.text = node.textContent
    // A new, empty block opens with its source showing, so it can be typed into.
    this.editing = this.text.trim() === ''

    this.dom = el('div', 'mermaid-block')
    this.dom.setAttribute('data-language', 'mermaid')

    const bar = el('div', 'mermaid-bar')
    bar.contentEditable = 'false'
    bar.appendChild(el('span', 'mermaid-label', 'mermaid'))
    this.button = el('button', 'mermaid-toggle')
    this.button.type = 'button'
    this.button.addEventListener('mousedown', (e) => e.preventDefault()) // keep the editor's selection
    this.button.addEventListener('click', () => this.setEditing(!this.editing, true))
    bar.appendChild(this.button)

    const pre = el('pre', 'mermaid-source')
    this.contentDOM = el('code', 'language-mermaid')
    pre.appendChild(this.contentDOM)

    const hint = el('div', 'mermaid-hint', 'Preview updates as you type')
    hint.contentEditable = 'false'

    this.errorBox = el('div', 'mermaid-error')
    this.errorBox.contentEditable = 'false'
    this.errorBox.setAttribute('role', 'status')

    this.diagram = el('div', 'mermaid-diagram')
    this.diagram.contentEditable = 'false'

    this.dom.append(bar, pre, hint, this.errorBox, this.diagram)
    views.set(this.dom, this)
    this.applyState()
    this.render()
  }

  setEditing(editing: boolean, fromButton = false) {
    if (editing === this.editing) return
    this.editing = editing
    this.applyState()
    if (!editing && fromButton) {
      // Leave the hidden source so typing can't change it unseen.
      ;(this.view.dom as HTMLElement).blur()
    }
  }

  private applyState() {
    this.dom.classList.toggle('is-editing', this.editing)
    this.button.textContent = this.editing ? 'Done' : 'Edit'
    this.button.setAttribute('aria-label', this.editing ? 'Done editing diagram' : 'Edit diagram')
  }

  private render() {
    const token = ++this.token
    const code = this.text
    if (code.trim() === '') {
      this.diagram.replaceChildren()
      this.showError(null)
      return
    }
    void renderMermaid(code).then((result) => {
      if (this.destroyed || token !== this.token) return
      if ('svg' in result) {
        this.diagram.innerHTML = result.svg
        this.showError(null)
      } else {
        this.showError(result.error)
      }
    })
  }

  private showError(message: string | null) {
    this.dom.classList.toggle('has-error', message !== null)
    this.errorBox.replaceChildren()
    if (message === null) return
    this.errorBox.append(el('strong', undefined, "Couldn't draw this diagram."), ` ${message}`)
  }

  update(node: PMNode) {
    if (!isMermaid(node)) return false
    if (node.textContent !== this.text) {
      this.text = node.textContent
      clearTimeout(this.timer)
      this.timer = setTimeout(() => this.render(), RENDER_DELAY_MS)
    }
    return true
  }

  // Clicks in the bar or the diagram belong to the view, not the editor.
  stopEvent(event: Event) {
    return !this.contentDOM.contains(event.target as Node)
  }

  ignoreMutation(mutation: ViewMutationRecord) {
    if (mutation.type === 'selection') return false
    return !this.contentDOM.contains(mutation.target)
  }

  destroy() {
    this.destroyed = true
    clearTimeout(this.timer)
  }
}

/** The code block the selection sits in, if it is a mermaid block. */
function mermaidBlockAt(view: EditorView): Node | null {
  const { $from, empty } = view.state.selection
  if (!empty || !isMermaid($from.parent)) return null
  return view.nodeDOM($from.before())
}

export const MermaidBlock = Extension.create({
  name: 'mermaidBlock',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('mermaidBlock'),
        props: {
          nodeViews: {
            codeBlock: (node, view) =>
              isMermaid(node) ? new MermaidBlockView(node, view) : new PlainCodeBlockView(node),
          },
        },
        // Moving the cursor into a diagram's hidden source opens it for editing.
        view: () => {
          let last: Node | null = null
          return {
            update(view) {
              const dom = mermaidBlockAt(view)
              if (dom && dom !== last && view.hasFocus()) views.get(dom)?.setEditing(true)
              last = dom
            },
          }
        },
      }),
    ]
  },
})
