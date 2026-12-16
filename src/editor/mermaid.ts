// Mermaid is large, so it is loaded only when a document has a ```mermaid
// block. It is bundled with the app (no CDN), so diagram text stays in the
// browser like everything else.

type MermaidApi = (typeof import('mermaid'))['default']

/** One green colour set, on Mermaid's "base" theme. */
export const mermaidThemeVariables = {
  primaryColor: '#E6F4EA',
  primaryBorderColor: '#2E7D4F',
  primaryTextColor: '#1E4D33',
  secondaryColor: '#F1F8F3',
  tertiaryColor: '#FFFFFF',
  lineColor: '#2E7D4F',
  textColor: '#1E4D33',
  edgeLabelBackground: '#FFFFFF',
  fontFamily: 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
  fontSize: '14px',
}

let loading: Promise<MermaidApi> | null = null

function loadMermaid(): Promise<MermaidApi> {
  loading ??= import('mermaid')
    .then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        themeVariables: mermaidThemeVariables,
      })
      return mermaid
    })
    .catch((err) => {
      loading = null // let a later render try again
      throw err
    })
  return loading
}

export type MermaidResult = { svg: string } | { error: string }

let seq = 0

function firstLine(err: unknown): string {
  const msg = err instanceof Error ? err.message : String((err as { message?: unknown })?.message ?? err)
  return msg.split('\n')[0].trim() || 'Unknown error'
}

/** Renders diagram source to an SVG string, or returns the first line of the error. */
export async function renderMermaid(code: string): Promise<MermaidResult> {
  let mermaid: MermaidApi
  try {
    mermaid = await loadMermaid()
  } catch {
    return { error: 'The diagram library could not be loaded. Check your connection and reload.' }
  }
  const id = `mermaid-svg-${++seq}`
  try {
    await mermaid.parse(code)
    const { svg } = await mermaid.render(id, code)
    return { svg }
  } catch (err) {
    // A failed render can leave its scratch element in the page.
    document.getElementById(id)?.remove()
    document.getElementById(`d${id}`)?.remove()
    return { error: firstLine(err) }
  }
}
