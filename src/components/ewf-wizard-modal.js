import { css, html } from 'lit'
import { customElement, property } from 'lit/decorators.js'

import { EwfModal } from './ewf-modal.js'
import './icon.js'

const WIZARD_MODAL_STYLES = css`
  .ewf-modal-frame.wizard {
    width: min(760px, 100%);
    max-height: calc(100vh - 32px);
    min-height: auto;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .ewf-modal-frame.wizard .ewf-modal-header {
    height: auto;
    min-height: 96px;
    position: relative;
    align-items: center;
    padding: 0 16px 0 24px;
    background: linear-gradient(45deg, #9dc66b 5%, #4fa49a 30%, #4361c2);
    color: #fff;
  }

  .ewf-modal-frame.wizard .wizard-title-row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    padding-right: 32px;
  }

  .ewf-modal-frame.wizard .wizard-title-icon {
    width: 20px;
    height: 20px;
    flex: none;
  }

  .wizard-title {
    color: inherit;
    padding: 0;
    margin: 0;
    text-align: left;
    align-self: auto;
  }

  .ewf-modal-frame.wizard .ewf-modal-close {
    color: #fffb;
    margin: 0;
    position: absolute;
    top: 8px;
    right: 8px;
  }

  .ewf-modal-frame.wizard .ewf-modal-body {
    text-align: left;
  }
`

@customElement('ewf-wizard-modal')
export class EwfWizardModal extends EwfModal {
  static styles = [EwfModal.styles, WIZARD_MODAL_STYLES]

  @property({ type: String }) accessor title = ''
  @property({ type: String }) accessor icon = ''

  onBackdropClick = (event) => {
    event?.stopPropagation?.()
    this.#emitWizardClose()
  }

  onCloseClick = (event) => {
    event?.stopPropagation?.()
    this.#emitWizardClose()
  }

  render() {
    return this.renderModal({
      frameClass: 'wizard',
      headerContent: html`
        <div class="wizard-title-row">
          ${this.icon
            ? html`<ewf-icon class="wizard-title-icon" name=${this.icon} aria-hidden="true"></ewf-icon>`
            : null}
          <div class="wizard-title mui--text-title">${this.title}</div>
        </div>
      `,
      bodyContent: html`<slot></slot>`,
    })
  }

  #emitWizardClose() {
    this.dispatchEvent(new CustomEvent('wizard-close', {
      bubbles: true,
      composed: true,
    }))
  }
}
