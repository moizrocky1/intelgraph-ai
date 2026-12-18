import { parse, type DefaultTreeAdapterMap } from 'parse5'
type Node = DefaultTreeAdapterMap['node']
const ignored = new Set([
  'script',
  'style',
  'header',
  'footer',
  'nav',
  'noscript',
  'aside',
  'form',
  'svg',
  'button',
  'template',
])
const blocks = new Set(['p', 'li', 'h1', 'h2', 'h3', 'tr', 'div', 'br', 'article', 'section', 'title'])
export function articleText(html: string) {
  const tree = parse(html)
  const parts: string[] = []
  let title = '',
    main = ''
  const articles: string[] = []
  function walk(node: Node, level: number, inArticle = false) {
    if (level > 160) return
    if ('value' in node) {
      parts.push(node.value)
      return
    }
    if (!('childNodes' in node)) return
    const tag = 'tagName' in node ? node.tagName : ''
    if (ignored.has(tag)) return
    if (blocks.has(tag)) parts.push('\n')
    const offset = parts.length
    for (const child of node.childNodes) walk(child, level + 1, inArticle || tag === 'article')
    if (tag === 'td' || tag === 'th') parts.push(' ')
    if (tag === 'title') title = parts.splice(offset).join('').trim()
    if (tag === 'main') main = parts.slice(offset).join('')
    if (tag === 'article' && !inArticle) {
      const segment = parts.slice(offset).join('')
      articles.push(segment)
    }
    if (blocks.has(tag)) parts.push('\n')
  }
  walk(tree, 0)
  const text = (articles.join('\n') || main || parts.join(''))
    .split(/\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
  return { title: title.slice(0, 170), text }
}
