import { css, html } from 'lit'

import { EwfElement } from './ewf-element.js'

export class EwfModal extends EwfElement {
  static styles = css`
    @keyframes ewf-modal-open-frame {
      0% {
        transform: scale(1);
      }
      25% {
        transform: scale(0.95);
      }
      50% {
        transform: scale(0.97);
      }
      75% {
        transform: scale(0.93);
      }
      100% {
        transform: scale(1);
      }
    }

    .ewf-modal-wrapper {
      display: flex;
      width: 100%;
      height: 100%;
      align-items: center;
      justify-content: center;
      margin: 0 auto;
      padding: 0;
      overflow: hidden;
      position: fixed;
      inset: 0;
      background: rgb(0, 0, 0, 0.3);
      backdrop-filter: blur(1px);
      box-sizing: border-box;
    }

    .ewf-modal-frame {
      position: relative;
      background: #fff;
      min-height: 400px;
      width: 450px;
      box-shadow: 5px 5px 10px rgb(0, 0, 0, 0.2);
      border-radius: 10px;
      animation: ewf-modal-open-frame 0.3s linear;
      box-sizing: border-box;
    }

    .ewf-modal-header {
      display: flex;
      flex-direction: row;
      height: 175px;
      border-top-left-radius: 5px;
      border-top-right-radius: 5px;
    }

    .ewf-modal-close {
      width: 30px;
      height: 30px;
      color: rgb(0, 0, 0, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: "Dosis", sans-serif;
      font-weight: 700;
      font-size: 16px;
      cursor: pointer;
      line-height: 30px;
      transition: color 0.5s;
      margin-left: auto;
      margin-right: 5px;
      margin-top: 5px;
      border: 0;
      background: transparent;
      padding: 0;
    }

    .ewf-modal-close:hover {
      color: rgb(0, 0, 0, 0.5);
    }

    .ewf-modal-body {
      padding: 30px;
      display: flex;
      flex-direction: column;
      text-align: center;
      font-family: "Source Sans Pro", Helvetica, sans-serif;
      box-sizing: border-box;
    }
  `

  emitModalClose(detail) {
    this.dispatchEvent(new CustomEvent('modal-close', {
      detail,
      bubbles: true,
      composed: true,
    }))
  }

  onBackdropClick = (event) => {
    event?.stopPropagation?.()
    this.emitModalClose()
  }

  onCloseClick = (event) => {
    event?.stopPropagation?.()
    this.emitModalClose()
  }

  onFrameClick = (event) => {
    event?.stopPropagation?.()
  }

  renderModal({
    wrapperClass = '',
    frameClass = '',
    headerClass = '',
    bodyClass = '',
    showClose = true,
    closeClass = '',
    headerContent = null,
    bodyContent = null,
  } = {}) {
    return html`
      <div class="ewf-modal-wrapper ${wrapperClass}" @click=${this.onBackdropClick}>
        <div class="ewf-modal-frame ${frameClass}" @click=${this.onFrameClick}>
          <div class="ewf-modal-header ${headerClass}">
            ${headerContent}
            ${showClose
              ? html`
                  <button
                    type="button"
                    class="ewf-modal-close ${closeClass}"
                    aria-label="Close"
                    @click=${this.onCloseClick}
                  >
                    X
                  </button>
                `
              : null}
          </div>
          <div class="ewf-modal-body ${bodyClass}">${bodyContent}</div>
        </div>
      </div>
    `
  }
}
