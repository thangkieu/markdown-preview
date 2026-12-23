/**
 * A table's delimiter row, such as `|---|:-:|` or `--- | ---`. One dash per
 * column is enough. A single column needs its leading pipe.
 */
export const TABLE_RULE =
  /^[ \t]*(?:\|[ \t]*:?-+:?[ \t]*\||\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)+\|?)[ \t]*$/m

const BLOCK = [
  /^ {0,3}#{1,6}\s+\S/m, // heading
  /^ {0,3}[-*+]\s+\S/m, // bullet / task
  /^ {0,3}\d+[.)]\s+\S/m, // ordered list
  /^ {0,3}>\s?\S/m, // blockquote
  /^ {0,3}(```|~~~)/m, // fence
  TABLE_RULE,
]
const INLINE = [
  /\*\*[^*\n]+\*\*/,
  /`[^`\n]+`/,
  /\[[^\]\n]+\]\([^)\s]+\)/,
]

export function looksLikeMarkdown(text: string): boolean {
  if (!text.trim()) return false
  return BLOCK.some((r) => r.test(text)) || INLINE.some((r) => r.test(text))
}

const STRONG_BLOCK = [
  /^ {0,3}#{1,6}\s+\S/m, // heading
  TABLE_RULE,
  /^ {0,3}(```|~~~)/m, // code fence
]

/**
 * Block-level syntax that rendered web pages don't leak into their plain text.
 * Weak signals (bullets, numbers, inline marks) are deliberately excluded.
 */
export function hasStrongBlockMarkdown(text: string): boolean {
  return STRONG_BLOCK.some((r) => r.test(text))
}
