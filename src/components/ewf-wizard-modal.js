import { css, html, nothing } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'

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

  .wizard-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }
`

@customElement('ewf-wizard-modal')
export class EwfWizardModal extends EwfModal {
  static styles = [EwfModal.styles, WIZARD_MODAL_STYLES]

  @property({ type: String }) accessor title = ''
  @property({ type: String }) accessor icon = ''
  @property({ attribute: false }) accessor steps = []
  @property({ attribute: false }) accessor initialStep = undefined
  @state() accessor currentStepId = undefined
  @state() accessor runningButtonId = null

  onCloseClick = (event) => {
    event?.stopPropagation?.()
    this.#emitWizardClose()
  }

  willUpdate(changedProperties) {
    if (changedProperties.has('steps') || changedProperties.has('initialStep')) {
      this.#ensureCurrentStep()
    }
  }

  render() {
    const step = this.#getCurrentStep()
    const stepContent = step ? this.#resolveStepContent(step) : nothing
    const buttons = step?.buttons || []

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
      bodyContent: html`
        <slot></slot>
        ${stepContent}
        ${buttons.length
          ? html`
              <div class="wizard-buttons">
                ${buttons.map((button) => this.#renderButton(button, step))}
              </div>
            `
          : nothing}
      `,
    })
  }

  #ensureCurrentStep() {
    if (!this.steps?.length) {
      this.currentStepId = undefined
      return
    }

    if (this.#getCurrentStep()) {
      return
    }

    const fallbackStepId =
      this.#findStep(this.initialStep)?.id ?? this.steps[0].id
    this.#goToStep(fallbackStepId, 'init')
  }

  #findStep(stepId) {
    return this.steps?.find((step) => Object.is(step.id, stepId))
  }

  #getCurrentStep() {
    return this.#findStep(this.currentStepId)
  }

  #resolveStepContent(step) {
    if (typeof step.content === 'function') {
      return step.content(this.#buildApi(step, null))
    }
    return step.content ?? nothing
  }

  #renderButton(button, step) {
    const api = this.#buildApi(step, button)
    const isDisabled = this.#isButtonDisabled(button, api)
    const className = this.#buttonClassName(button)
    const buttonId = button.id ?? button.label

    return html`
      <button
        class=${className}
        ?disabled=${isDisabled}
        @click=${(event) => this.#onButtonClick(button, step, buttonId, event)}
      >
        ${button.label}
      </button>
    `
  }

  #buttonClassName(button) {
    const variant = button.variant || 'default'
    const classes = ['mui-btn']

    if (variant === 'primary') classes.push('mui-btn--primary')
    else if (variant === 'danger') classes.push('mui-btn--danger')

    if (button.className) classes.push(button.className)

    return classes.join(' ')
  }

  #isButtonDisabled(button, api) {
    if (this.runningButtonId !== null) return true
    if (typeof button.disabled === 'function') return !!button.disabled(api)
    return !!button.disabled
  }

  async #onButtonClick(button, step, buttonId, event) {
    event?.stopPropagation?.()
    const api = this.#buildApi(step, button)

    if (this.#isButtonDisabled(button, api)) {
      return
    }

    this.runningButtonId = buttonId
    try {
      if (button.action) {
        await button.action(api)
      }

      if (button.close) {
        this.#emitWizardClose()
        return
      }

      const nextStepId =
        button.nextStep !== undefined
          ? button.nextStep
          : (typeof step.nextStep === 'function'
            ? step.nextStep(api)
            : step.nextStep)

      if (nextStepId !== undefined) {
        this.#goToStep(nextStepId, 'button')
      }
    } catch (error) {
      this.dispatchEvent(new CustomEvent('wizard-action-error', {
        detail: {
          error,
          stepId: step?.id,
          buttonId: button?.id ?? button?.label,
        },
        bubbles: true,
        composed: true,
      }))
    } finally {
      this.runningButtonId = null
    }
  }

  #goToStep(stepId, reason) {
    const step = this.#findStep(stepId)
    if (!step) {
      return
    }

    const previousStepId = this.currentStepId
    this.currentStepId = step.id

    this.dispatchEvent(new CustomEvent('wizard-step-change', {
      detail: {
        stepId: step.id,
        previousStepId,
        reason,
      },
      bubbles: true,
      composed: true,
    }))
  }

  #buildApi(step, button) {
    return {
      stepId: step?.id,
      buttonId: button?.id ?? button?.label,
      goToStep: (stepId) => this.#goToStep(stepId, 'api'),
      close: () => this.#emitWizardClose(),
      requestUpdate: () => this.requestUpdate(),
      host: this,
    }
  }

  #emitWizardClose() {
    this.dispatchEvent(new CustomEvent('wizard-close', {
      detail: {
        stepId: this.currentStepId,
      },
      bubbles: true,
      composed: true,
    }))
  }
}
