import { LitElement } from 'lit'

import appCssUrl from '../assets/app.css?url'

const SHARED_APP_CSS_ATTR = 'data-ewf-shared-app-css'

export class EwfElement extends LitElement {
  createRenderRoot() {
    const renderRoot = super.createRenderRoot()

    if (!renderRoot.querySelector(`link[${SHARED_APP_CSS_ATTR}]`)) {
      const link = document.createElement('link')
      link.setAttribute(SHARED_APP_CSS_ATTR, '')
      link.rel = 'stylesheet'
      link.href = appCssUrl
      renderRoot.prepend(link)
    }

    return renderRoot
  }
}
