import { css, html } from 'lit'
import { customElement, property, query, state } from 'lit/decorators.js'
import { EwfElement } from './ewf-element.js'

@customElement('ewf-autocomplete')
export class EwfAutocomplete extends EwfElement {
    static formAssociated = true

    @property() accessor value = undefined
    @property() accessor placeholder = undefined
    @property() accessor label = undefined
    @property() accessor options = undefined
    @property({ type: Boolean, attribute: 'allow-refresh' }) accessor allowRefresh = false
    @query('#field') accessor field

    @state() accessor showLoader = true
    running = false
    _internals = null

    autocompleteCleanup = null
    retryTimer = null
    loadVersion = 0

    static styles = css`
        .autocomplete {
            position: relative;
        }

        .refresh-button {
            position: absolute;
            right: 1px;
            top: 50%;
            border: none;
            background: transparent;
            padding: 0;
        }

        .autocomplete-items {
            position: absolute;
            border: 1px solid #d4d4d4;
            border-bottom: none;
            border-top: none;
            z-index: 99;
            /*position the autocomplete items to be the same width as the container:*/
            top: 100%;
            left: 0;
            right: 0;
        }

        .autocomplete-items div {
            padding: 5px;
            cursor: pointer;
            background-color: #fff;
            border-bottom: 1px solid #d4d4d4;
        }

        /*when hovering an item:*/
        .autocomplete-items div:hover {
            background-color: #e9e9e9;
        }

        /*when navigating through the items using the arrow keys:*/
        .autocomplete-active {
            background-color: DodgerBlue !important;
            color: #ffffff;
        }
    `

    constructor() {
        super()
        this._internals = this.attachInternals()
    }

    render() {
        return html`
            <div class="autocomplete mui-textfield" style="position:relative;">
                <div style="display: ${this.showLoader ? 'block' : 'none'};" class="loader"></div>
                ${this.allowRefresh && !this.showLoader
                    ? html`<button
                        type="button"
                        class="refresh-button"
                        @click=${this._refreshOptions}
                        title="Refresh options"
                        aria-label="Refresh options"
                    >
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12,2.99a9.03,9.03,0,0,1,6.36,2.65L15.986,8.014h5.83a1.146,1.146,0,0,0,1.146-1.146V1.038L20.471,3.529A11.98,11.98,0,0,0,0,12H2.99A9.02,9.02,0,0,1,12,2.99Z"/><path d="M21.01,12A8.994,8.994,0,0,1,5.64,18.36l2.374-2.374H1.993a.956.956,0,0,0-.955.955v6.021l2.491-2.491A11.98,11.98,0,0,0,24,12Z"/></svg>
                    </button>`
                    : null}
                <input id="field" type="text" placeholder="${this.placeholder}" autocomplete="off"
                       .value="${this.value}"
                       @input="${this._dispatchChange}"
                />
                <label for="field">${this.label}</label>
            </div>
        `
    }

    disconnectedCallback() {
        this.running = false
        this._clearRetryTimer()
        this.autocompleteCleanup?.()
        this.autocompleteCleanup = null
        super.disconnectedCallback()
    }

    updated(changedProperties) {
        if (changedProperties.has('value')) {
            this._internals.setFormValue(this.value)
        }

        if (!this.running) {
            this.running = true
            this._startOptionsLoad()
            return
        }

        if (changedProperties.has('options')) {
            this._startOptionsLoad()
        }
    }

    _dispatchChange(e) {
        this.value = e.target.value
        this.dispatchEvent(new CustomEvent('value-changed', {
            detail: { value: this.value },
            bubbles: true,
            composed: true
        }))
    }

    _clearRetryTimer() {
        if (this.retryTimer) {
            clearTimeout(this.retryTimer)
            this.retryTimer = null
        }
    }

    _scheduleRetry(version) {
        this._clearRetryTimer()
        this.retryTimer = setTimeout(() => {
            this._getOptions(version)
        }, 2000)
    }

    _startOptionsLoad() {
        this.showLoader = true
        this.loadVersion += 1
        const version = this.loadVersion
        this._clearRetryTimer()
        this.autocompleteCleanup?.()
        this.autocompleteCleanup = null
        this._getOptions(version)
    }

    _refreshOptions(e) {
        e.preventDefault()
        if (this.showLoader) return
        this._startOptionsLoad()
    }

    _getOptions(version = this.loadVersion) {
        if (version !== this.loadVersion || !this.isConnected) return

        if (typeof this.options !== 'function') {
            this.showLoader = false
            return
        }

        this.options((values) => {
            if (!this.isConnected || version !== this.loadVersion) {
                return
            }

            if (values) {
                this._clearRetryTimer()
                this.showLoader = false
                this._autocomplete(this.field, values)
            } else {
                this._scheduleRetry(version)
            }
        })
    }

    _autocomplete(inp, arr) {
        if (!inp) return

        this.autocompleteCleanup?.()

        let currentFocus = -1
        const renderRoot = this.renderRoot
        const doc = this.ownerDocument || document
        const listId = `${inp.id}-autocomplete-list`

        const closeAllLists = (elmnt) => {
            const lists = renderRoot.querySelectorAll('.autocomplete-items')
            for (let i = 0; i < lists.length; i++) {
                const list = lists[i]
                if (elmnt !== list && elmnt !== inp && !list.contains(elmnt)) {
                    list.remove()
                }
            }
        }

        const removeActive = (items) => {
            if (!items) return
            for (let i = 0; i < items.length; i++) {
                items[i].classList.remove('autocomplete-active')
            }
        }

        const addActive = (items) => {
            if (!items || items.length === 0) return
            removeActive(items)
            if (currentFocus >= items.length) currentFocus = 0
            if (currentFocus < 0) currentFocus = items.length - 1
            items[currentFocus].classList.add('autocomplete-active')
        }

        const handler = (e) => {
            const val = e.target.value
            e.stopPropagation()
            closeAllLists()
            currentFocus = -1

            const listEl = doc.createElement('div')
            listEl.setAttribute('id', listId)
            listEl.setAttribute('class', 'autocomplete-items')
            inp.parentNode?.appendChild(listEl)

            for (let i = 0; i < arr.length; i++) {
                const option = String(arr[i])
                if (val.length === 0 || option.substr(0, val.length).toUpperCase() === val.toUpperCase()) {
                    const optionEl = doc.createElement('div')
                    optionEl.innerHTML = '<strong>' + option.substr(0, val.length) + '</strong>'
                    optionEl.innerHTML += option.substr(val.length)
                    optionEl.innerHTML += '<input type="hidden" value="' + option + '">'
                    optionEl.addEventListener('click', () => {
                        const nextValue = optionEl.getElementsByTagName('input')[0]?.value ?? ''
                        inp.value = nextValue
                        this.value = nextValue
                        this.dispatchEvent(new CustomEvent('value-changed', {
                            detail: { value: inp.value },
                            bubbles: true,
                            composed: true
                        }))
                        closeAllLists()
                    })
                    listEl.appendChild(optionEl)
                }
            }
        }

        const onKeydown = (e) => {
            let items = renderRoot.getElementById(listId)
            if (items) items = items.getElementsByTagName('div')

            if (e.key === 'ArrowDown') {
                currentFocus++
                addActive(items)
            } else if (e.key === 'ArrowUp') {
                currentFocus--
                addActive(items)
            } else if (e.key === 'Enter') {
                e.preventDefault()
                if (currentFocus > -1 && items) {
                    items[currentFocus]?.click()
                }
            }
        }

        const onDocumentClick = (e) => {
            const path = e.composedPath?.() || []
            if (path.includes(this)) return
            closeAllLists(e.target)
        }

        inp.addEventListener('input', handler)
        inp.addEventListener('click', handler)
        inp.addEventListener('keydown', onKeydown)
        doc.addEventListener('click', onDocumentClick)

        this.autocompleteCleanup = () => {
            inp.removeEventListener('input', handler)
            inp.removeEventListener('click', handler)
            inp.removeEventListener('keydown', onKeydown)
            doc.removeEventListener('click', onDocumentClick)
            closeAllLists()
        }
    }
}
