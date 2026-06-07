import { promises as fs } from 'fs'
import path from 'path'

const SHARED_APP_CSS_ATTR = 'data-ewf-shared-app-css'
const SHARED_APP_CSS_LINK_RE = new RegExp(`<link[^>]*${SHARED_APP_CSS_ATTR}[^>]*>`, 'i')
const CSS_IMPORT_RE = /@import\s+['"]([^'"\n]+)['"]\s*;/g

function inlineForHtml(code, tagName) {
  return code.replace(new RegExp(`</${tagName}`, 'gi'), `<\\/${tagName}`)
}

async function readCssWithImports(filePath, stack = new Set()) {
  const normalized = path.resolve(filePath)
  if (stack.has(normalized)) {
    return ''
  }

  stack.add(normalized)
  let css = await fs.readFile(normalized, 'utf8')
  const fromDir = path.dirname(normalized)

  const imports = [...css.matchAll(CSS_IMPORT_RE)]
  if (imports.length === 0) {
    stack.delete(normalized)
    return css
  }

  let output = ''
  let cursor = 0
  for (const match of imports) {
    const [statement, specifier] = match
    output += css.slice(cursor, match.index)
    cursor = match.index + statement.length

    if (!specifier.startsWith('.')) {
      output += statement
      continue
    }

    const importedPath = path.resolve(fromDir, specifier)
    output += await readCssWithImports(importedPath, stack)
  }

  output += css.slice(cursor)
  stack.delete(normalized)
  return output
}

export function devInlineSharedCssPlugin() {
  let root = process.cwd()

  return {
    name: 'dev-inline-shared-css',
    apply: 'serve',
    configResolved(config) {
      root = config.root || process.cwd()
    },
    async transformIndexHtml(html) {
      const linkTag = html.match(SHARED_APP_CSS_LINK_RE)?.[0]
      if (!linkTag) {
        return html
      }

      const href = linkTag.match(/href=(['"])(.*?)\1/i)?.[2]
      if (!href) {
        return html
      }

      const sourcePath = href.startsWith('/')
        ? path.resolve(root, href.slice(1))
        : path.resolve(root, href)

      try {
        const css = await readCssWithImports(sourcePath)
        return html.replace(
          SHARED_APP_CSS_LINK_RE,
          `<style ${SHARED_APP_CSS_ATTR}>${inlineForHtml(css, 'style')}</style>`
        )
      } catch {
        return html
      }
    },
  }
}
