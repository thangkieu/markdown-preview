# Markdown Preview

Paste markdown, see it rendered Notion-style, edit it in place, and copy any selection back out as **markdown**.

Static, client-only web app. No backend, no database, no network calls.

## Features

- **Paste markdown** and it renders as blocks: headings, lists, task lists, tables, blockquotes, code blocks, images, links, and inline marks (including bold or links wrapping `code`).
- **Mermaid diagrams.** A ` ```mermaid ` code block is drawn as a diagram in one green colour set. **Edit** shows the source above a live preview, and a mistake in the source shows the error with the source kept on screen. The Mermaid library is bundled with the app and loads only when a diagram appears, so diagram text stays in the browser. Copying still gives the original fence.
- **Tables.** Paste one, or type it: a header line like `| a | b |`, then `|---|---|` and Enter. Tab moves to the next cell and adds a row at the end. Column alignment (`:---:`) is kept, and wide tables scroll sideways.
- **Edit in the rendered view.** No separate source pane.
- **Copy as markdown.** Selecting any part and copying puts markdown on the clipboard (`text/plain`); `text/html` is kept for rich paste targets. Table cell selections copy as markdown tables.
- **Saved documents.** Edits autosave to your browser's IndexedDB (no server). A bar at the top lets you start a **New** doc or **Delete** the current one. The button with the open doc's title opens a small popup listing your saved docs, newest first, with when each was last edited and a search box; pick one to switch to it. Esc or a click outside closes it, and the arrow keys move through the list. The last doc reopens on your next visit. Titles come from the first heading or line. Empty new docs aren't saved.
- **Analytics.** Production builds send page views to Google Analytics (GA4, the same property as Where did I put it), with Google signals and ad personalisation off. Your markdown is never sent. Set `VITE_GA_ID` to use another ID, or to an empty value to turn it off.
- **Floating table of contents** on the right (h1–h3), with click-to-jump and a highlight for the section in view. Hidden when there are no headings and below 1100px wide.
- **Empty state** with an icon and message, centered on the page.

### Paste behavior

| Clipboard | Result |
|---|---|
| Plain markdown text | Parsed as markdown |
| Markdown source with HTML wrapper (editors, terminals) | Parsed as markdown from the plain text |
| Plain text with a heading, table, or code fence, even with rich HTML | Parsed as markdown |
| Rich HTML from a web page (links, bold, lists) without those markers | Default rich paste, so links are kept |
| Copies from this editor with real structure | Default paste |
| Pasting into a code block | Inserted literally |
| Inline-only markdown (e.g. `` `npm i` ``) mid-paragraph | Stays inline, doesn't split the paragraph |

If markdown can't be inserted, the plain text is pasted literally and a warning is logged to the console.

## Tech stack

Vite, React 19, TypeScript, [Tiptap v3](https://tiptap.dev) (with the official `@tiptap/markdown` package), Vitest + Testing Library.

## Getting started

Requires Node 22+.

```bash
npm install
npm run dev        # dev server
npm test           # run the test suite (Vitest, jsdom)
npx tsc            # type check
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

## Project structure

```
src/
  App.tsx                     page shell
  main.tsx                    entry
  styles.css                  Notion-like styles
  editor/
    MarkdownEditor.tsx        editor + paste/copy wiring
    extensions.ts             Tiptap extensions (markdown, tables, tasks, images, ...)
    mermaidBlock.ts           code block view that draws ```mermaid blocks as diagrams
    mermaid.ts                lazy Mermaid loader, green theme, render helper
    typedTable.ts             turns a typed header and rule line into a table on Enter
    looksLikeMarkdown.ts      paste heuristics (weak and strong markdown signals)
    isRichHtml.ts             tells structured clipboard HTML from plain-text wrappers
    sliceToMarkdown.ts        selection to markdown serializer used for copy
    extractHeadings.ts        heading list for the outline
    Outline.tsx               floating table of contents
    EmptyState.tsx            centered empty state
src/docs/                     docStore.ts (IndexedDB), useDocuments.ts (autosave), DocBar.tsx (top bar), DocsMenu.tsx (docs list popup)
public/                       favicon, icons, og-image, robots.txt, sitemap.xml, _headers
scripts/generate-images.mjs   renders PNG icons and the social preview
docs/superpowers/             design spec and implementation plan
```

Tests sit next to the modules they cover (`*.test.ts(x)`).

## Deploy

It's a static site: build, then serve `dist/`.

**Cloudflare Pages (direct upload):**

```bash
npm run build
npx wrangler login
npx wrangler pages deploy dist --project-name markdown-preview
```

**Cloudflare Pages (Git integration):** build command `npm run build`, output directory `dist`, env var `NODE_VERSION=22`.

Any other static host works the same way (Vercel, Netlify, GitHub Pages, S3).

## SEO

- `index.html` carries the title, description, canonical URL, Open Graph and Twitter tags, and JSON-LD (`WebApplication`) for `https://markdown.purrspective.uk/`. If the domain changes, update it there, in `public/robots.txt`, `public/sitemap.xml` and `scripts/generate-images.mjs`; `src/seo.test.ts` pins the URL.
- The empty state's text is also written statically inside `#root` in `index.html`, so crawlers without JavaScript see a heading and description. Keep it in sync with `EmptyState.tsx`.
- `public/_headers` sets long-lived caching for hashed assets and basic security headers (Cloudflare).
- Regenerate the PNG icons and the 1200x630 social preview from SVG with `node scripts/generate-images.mjs`.
- Submit the site and `sitemap.xml` in Google Search Console to speed up indexing.

## Known limitations

- **Very large pastes are slow.** The markdown parser slows down faster than the input grows: about 0.5 s for 100 KB, about 2 s for 200 KB, and tens of seconds around 1 MB.
- **Round-trip normalizes some formatting**, for example `*` bullets become `-`.
- Some edge-case selections (partial nested lists, text selections spanning table cells) copy valid markdown but with approximated structure.
- Literal text that looks like markdown (e.g. a paragraph starting with `- `) isn't escaped on copy.
- Light theme only.
