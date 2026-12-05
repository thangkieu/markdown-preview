import 'fake-indexeddb/auto'
import { describe, expect, test } from 'vitest'
import { deleteDoc, deriveTitle, getDoc, listDocs, putDoc } from './docStore'

describe('deriveTitle', () => {
  test('uses the first heading or line, stripped of syntax', () => {
    expect(deriveTitle('# Hello **world**\n\nbody')).toBe('Hello world')
    expect(deriveTitle('\n\n- [ ] first task')).toBe('first task')
    expect(deriveTitle('')).toBe('Untitled')
    expect(deriveTitle('x'.repeat(100))).toHaveLength(61)
  })
})

describe('docStore (IndexedDB)', () => {
  test('put, list (newest first), get, delete', async () => {
    await putDoc('a', '# First')
    await new Promise((r) => setTimeout(r, 5))
    await putDoc('b', '# Second')
    expect((await listDocs()).map((d) => d.title)).toEqual(['Second', 'First'])
    expect((await getDoc('a'))?.markdown).toBe('# First')
    await putDoc('a', '# First edited')
    expect((await listDocs())[0].title).toBe('First edited')
    await deleteDoc('a')
    await deleteDoc('b')
    expect(await listDocs()).toEqual([])
  })
})
