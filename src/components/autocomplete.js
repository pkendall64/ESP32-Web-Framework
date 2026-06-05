import {html, LitElement} from 'lit'
import {customElement, property, query, state} from "lit/decorators.js";

@customElement('field-autocomplete')
export class Autocomplete extends LitElement {
    static formAssociated = true;

    @property() accessor value = undefined
    @property() accessor placeholder = undefined
    @property() accessor label = undefined
    @property() accessor options = undefined
    @query('#field') accessor field

    @state() accessor showLoader = true
    @state() accessor running = false
    @state() accessor _internals

    constructor() {
        super()
        this._getOptions = this._getOptions.bind(this)
        this._internals = this.attachInternals();
    }

    createRenderRoot() {
        return this
    }

    render() {
        return html`
            <div class="autocomplete mui-textfield" style="position:relative;">
                <div style="display: ${this.showLoader ? 'block' : 'none'};" class="loader"></div>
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
    }

    updated(changedProperties) {
        if (!this.running) this._getOptions()
        this.running = true
        if (changedProperties.has('value')) {
            this._internals.setFormValue(this.value);
        }
    }

    _dispatchChange(e) {
        this.value = e.target.value;
        // Dispatch event to parent
        this.dispatchEvent(new CustomEvent('value-changed', {
            detail: { value: this.value },
            bubbles: true,   // Allows parent to listen to this event
            composed: true   // Allows event to cross shadow DOM boundaries
        }));
    }

    _getOptions() {
        const self = this
        this.options((values) => {
            if (values) {
                self.showLoader = false
                self._autocomplete(self.field, values)
            } else {
                setTimeout(self._getOptions, 2000)
            }
        })
    }

    _autocomplete(inp, arr) {
        /* the autocomplete function takes two arguments,
        the text field element and an array of possible autocompleted values: */
        let currentFocus
        const self = this

        /* execute a function when someone writes in the text field: */
        function handler(e) {
            let b
            const val = e.target.value

            e.stopPropagation()
            /* close any already open lists of autocompleted values */
            closeAllLists()
            currentFocus = -1
            /* create a DIV element that will contain the items (values): */
            const a = document.createElement('DIV')
            a.setAttribute('id', this.id + 'autocomplete-list')
            a.setAttribute('class', 'autocomplete-items')
            /* append the DIV element as a child of the autocomplete container: */
            this.parentNode.appendChild(a)
            /* for each item in the array... */
            for (let i = 0; i < arr.length; i++) {
                /* check if the item starts with the same letters as the text field value :*/
                if (val.length === 0 || arr[i].substr(0, val.length).toUpperCase() === val.toUpperCase()) {
                    /* create a DIV element for each matching element: */
                    b = document.createElement('DIV')
                    /* make the matching letters bold :*/
                    b.innerHTML = '<strong>' + arr[i].substr(0, val.length) + '</strong>'
                    b.innerHTML += arr[i].substr(val.length)
                    /* insert a input field that will hold the current array item's value: */
                    b.innerHTML += '<input type="hidden" value="' + arr[i] + '">'
                    /* execute a function when someone clicks on the item value (DIV element): */
                    b.addEventListener('click', ((arg) => (e) => {
                        /* insert the value for the autocomplete text field: */
                        inp.value = arg.getElementsByTagName('input')[0].value
                        this.dispatchEvent(new CustomEvent('value-changed', {
                            detail: { value: inp.value },
                            bubbles: true,   // Allows parent to listen to this event
                            composed: true   // Allows event to cross shadow DOM boundaries
                        }));
                        /* close the list of autocompleted values,
                        (or any other open lists of autocompleted values: */
                        closeAllLists()
                    })(b))
                    a.appendChild(b)
                }
            }
        }
        inp.addEventListener('input', handler)
        inp.addEventListener('click', handler)

        /* execute a function presses a key on the keyboard: */
        inp.addEventListener('keydown', (e) => {
            let x = document.getElementById(inp.id + 'autocomplete-list')
            if (x) x = x.getElementsByTagName('div')
            if (e.keyCode == 40) {
                /* If the arrow DOWN key is pressed,
                increase the currentFocus variable: */
                currentFocus++
                /* and and make the current item more visible: */
                addActive(x)
            } else if (e.keyCode == 38) { // up
                /* If the arrow UP key is pressed,
                decrease the currentFocus variable: */
                currentFocus--
                /* and and make the current item more visible: */
                addActive(x)
            } else if (e.keyCode == 13) {
                /* If the ENTER key is pressed, prevent the form from being submitted, */
                e.preventDefault()
                if (currentFocus > -1) {
                    /* and simulate a click on the "active" item: */
                    if (x) x[currentFocus].click()
                }
            }
        })
        function addActive(x) {
            /* a function to classify an item as "active": */
            if (!x) return false
            /* start by removing the "active" class on all items: */
            removeActive(x)
            if (currentFocus >= x.length) currentFocus = 0
            if (currentFocus < 0) currentFocus = (x.length - 1)
            /* add class "autocomplete-active": */
            x[currentFocus].classList.add('autocomplete-active')
        }
        function removeActive(x) {
            /* a function to remove the "active" class from all autocomplete items: */
            for (let i = 0; i < x.length; i++) {
                x[i].classList.remove('autocomplete-active')
            }
        }
        function closeAllLists(elmnt) {
            /* close all autocomplete lists in the document,
            except the one passed as an argument: */
            const x = document.getElementsByClassName('autocomplete-items')
            for (let i = 0; i < x.length; i++) {
                if (elmnt != x[i] && elmnt != inp) {
                    x[i].parentNode.removeChild(x[i])
                }
            }
        }
        /* execute a function when someone clicks in the document: */
        document.addEventListener('click', (e) => {
            closeAllLists(e.target)
        })
    }
}
