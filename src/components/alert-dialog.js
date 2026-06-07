import { css, html } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { unsafeHTML } from 'lit/directives/unsafe-html.js'
import { unsafeSVG } from 'lit/directives/unsafe-svg.js'

import { getAlertIconSvg, resolveAlertType } from './alert-icons.js'
import { EwfModal } from './ewf-modal.js'

const ALERT_DIALOG_STYLES = css`
  .alert-img {
    height: 80px;
    position: absolute;
    left: 0;
    right: 0;
    margin-left: auto;
    margin-right: auto;
    align-self: center;
  }

  .alert-title {
    font-size: 18px !important;
    font-family: "Source Sans Pro", Helvetica, sans-serif;
    font-weight: 700;
    margin-bottom: 35px;
    color: #222;
    align-self: center;
  }

  .alert-message {
    font-size: 15px !important;
    color: #666;
    font-family: "Source Sans Pro", Helvetica, sans-serif;
    font-weight: 400;
    text-align: center;
    margin-bottom: 35px;
    line-height: 1.6;
    align-self: center;
  }

  .question-buttons {
    display: flex;
    flex-direction: row;
    justify-content: center;
  }

  .error-btn:hover {
    background: #e5a4b4;
  }

  .success-btn:hover {
    background: #6edaa4;
  }

  .info-btn:hover {
    background: #c3e6fb;
  }

  .question-btn:hover {
    background: #bacee4;
  }
`

@customElement('ewf-alert-dialog')
export class EwfAlertDialog extends EwfModal {
  static styles = [EwfModal.styles, ALERT_DIALOG_STYLES]

  @property({ type: String }) accessor type = 'error'
  @property({ type: String }) accessor title = ''
  @property({ type: String }) accessor message = ''
  @property({ type: String }) accessor buttonText = 'OK'
  @property({ type: String }) accessor confirmText = 'OK'
  @property({ type: String }) accessor cancelText = 'Cancel'

  onBackdropClick = (event) => {
    this.#onResolve(event)
  }

  onCloseClick = (event) => {
    this.#onResolve(event)
  }

  render() {
    const type = resolveAlertType(this.type)

    return this.renderModal({
      headerClass: `${type}-bg`,
      headerContent: unsafeSVG(getAlertIconSvg(type)),
      bodyContent: html`
        <span class="alert-title">${this.title}</span>
        <span class="alert-message">${unsafeHTML(String(this.message || ''))}</span>
        ${type === 'question'
          ? html`
              <div class="question-buttons">
                <button
                  class="confirm-button error-bg error-btn mui-btn mui-btn--danger"
                  @click=${this.#onConfirm}
                >
                  ${this.confirmText}
                </button>
                <button
                  class="cancel-button question-bg question-btn mui-btn"
                  @click=${this.#onResolve}
                >
                  ${this.cancelText}
                </button>
              </div>
            `
          : html`
              <button class="alert-button ${type}-bg ${type}-btn mui-btn mui-btn--primary" @click=${this.#onResolve}>
                ${this.buttonText}
              </button>
            `}
      `,
    })
  }

  #emitResolve(value) {
    this.dispatchEvent(new CustomEvent('alert-resolve', {
      detail: value,
      bubbles: true,
      composed: true,
    }))
  }

  #onResolve = (event) => {
    event?.stopPropagation?.()
    this.#emitResolve()
  }

  #onConfirm = (event) => {
    event?.stopPropagation?.()
    this.#emitResolve('confirm')
  }
}

export function openAlertDialog(options = {}) {
  return new Promise((resolve) => {
    const dialog = document.createElement('ewf-alert-dialog')

    dialog.type = options.type || 'error'
    dialog.title = options.title || ''
    dialog.message = options.message || ''
    dialog.buttonText = options.buttonText || 'OK'
    dialog.confirmText = options.confirmText || 'OK'
    dialog.cancelText = options.cancelText || 'Cancel'

    dialog.addEventListener('alert-resolve', (event) => {
      dialog.remove()
      resolve(event.detail)
    }, { once: true })

    document.body.appendChild(dialog)
  })
}
