import { LitElement } from 'lit'

const SHARED_APP_CSS_ATTR = 'data-ewf-shared-app-css'
const SHARED_APP_CSS_STYLE_SELECTOR = `style[${SHARED_APP_CSS_ATTR}]`
const SHARED_APP_CSS_LINK_SELECTOR = `link[${SHARED_APP_CSS_ATTR}], link[rel="stylesheet"][href*="src/assets/all.css"]`
const SHARED_APP_CSS_ANY_SELECTOR = `${SHARED_APP_CSS_STYLE_SELECTOR}, ${SHARED_APP_CSS_LINK_SELECTOR}`

let sharedAppStylesheet = null
let sharedAppCssText = null

function getSharedCssSourceNode() {
  return document.head?.querySelector(SHARED_APP_CSS_ANY_SELECTOR) || document.querySelector(SHARED_APP_CSS_ANY_SELECTOR)
}

function getSharedCssText() {
  if (sharedAppCssText !== null) {
    return sharedAppCssText
  }

  const styleEl = document.head?.querySelector(SHARED_APP_CSS_STYLE_SELECTOR) || document.querySelector(SHARED_APP_CSS_STYLE_SELECTOR)
  sharedAppCssText = styleEl?.textContent || ''
  return sharedAppCssText
}

function supportsConstructableStylesheets(renderRoot) {
  return (
    renderRoot &&
    'adoptedStyleSheets' in renderRoot &&
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype
  )
}

function applySharedStylesheet(renderRoot) {
  if (!supportsConstructableStylesheets(renderRoot)) {
    return false
  }

  const cssText = getSharedCssText()
  if (!cssText) {
    return false
  }

  if (!sharedAppStylesheet) {
    sharedAppStylesheet = new CSSStyleSheet()
    sharedAppStylesheet.replaceSync(cssText)
  }

  if (!renderRoot.adoptedStyleSheets.includes(sharedAppStylesheet)) {
    renderRoot.adoptedStyleSheets = [sharedAppStylesheet, ...renderRoot.adoptedStyleSheets]
  }

  return true
}

function applySharedStyleNode(renderRoot) {
  if (renderRoot.querySelector(`[${SHARED_APP_CSS_ATTR}]`)) {
    return
  }

  const sourceNode = getSharedCssSourceNode()
  if (!sourceNode) {
    return
  }

  const clonedNode = sourceNode.cloneNode(true)
  clonedNode.setAttribute(SHARED_APP_CSS_ATTR, '')
  renderRoot.prepend(clonedNode)
}

function ensureSharedAppStyles(renderRoot) {
  if (applySharedStylesheet(renderRoot)) {
    return
  }

  applySharedStyleNode(renderRoot)
}

export class EwfElement extends LitElement {
  createRenderRoot() {
    const renderRoot = super.createRenderRoot()
    ensureSharedAppStyles(renderRoot)
    return renderRoot
  }
}
