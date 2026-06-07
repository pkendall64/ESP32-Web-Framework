import { LitElement } from 'lit'

const SHARED_APP_CSS_ATTR = 'data-ewf-shared-app-css'
const SHARED_APP_STYLE_SELECTOR = `style[${SHARED_APP_CSS_ATTR}]`

let sharedAppStylesheet = null

function canAdoptStylesheets(renderRoot) {
  return (
    renderRoot &&
    'adoptedStyleSheets' in renderRoot &&
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype
  )
}

function getSharedAppStylesheetFrom(styleNode) {
  if (!sharedAppStylesheet) {
    sharedAppStylesheet = new CSSStyleSheet()
    sharedAppStylesheet.replaceSync(styleNode.textContent || '')
  }
  return sharedAppStylesheet
}

function ensureSharedAppStyles(renderRoot) {
  if (!canAdoptStylesheets(renderRoot)) {
    return
  }

  // Framework assumption: shared app CSS is exposed as one marked <style> node.
  const sourceStyle = document.querySelector(SHARED_APP_STYLE_SELECTOR)
  if (!sourceStyle) {
    return
  }

  const stylesheet = getSharedAppStylesheetFrom(sourceStyle)
  if (!renderRoot.adoptedStyleSheets.includes(stylesheet)) {
    renderRoot.adoptedStyleSheets = [stylesheet, ...renderRoot.adoptedStyleSheets]
  }
}

export class EwfElement extends LitElement {
  createRenderRoot() {
    const renderRoot = super.createRenderRoot()
    ensureSharedAppStyles(renderRoot)
    return renderRoot
  }
}
