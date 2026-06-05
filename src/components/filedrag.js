import {html, LitElement} from 'lit';
import {customElement, property} from "lit/decorators.js";

@customElement('file-drop')
export class FileDrop extends LitElement {
    @property()
    accessor label

    constructor() {
        super();
        this._projectedHTML = '';
    }

    createRenderRoot() {
        return this;
    }

    connectedCallback() {
        // Capture initial light-DOM children before Lit renders and replaces them
        // This emulates <slot> when using light DOM (createRenderRoot returns `this`)
        if (this._projectedHTML === '' && this.innerHTML.trim() !== '') {
            this._projectedHTML = this.innerHTML;
            this.innerHTML = '';
        }
        super.connectedCallback();
    }

    render() {
        return html`
            <style>
                .upload > label > input {
                    clip: rect(0 0 0 0);
                    clip-path: inset(50%);
                    height: 1px;
                    overflow: hidden;
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    white-space: nowrap;
                    width: 1px;
                }

                .upload > label {
                    cursor: pointer;
                    padding: 10px 16px 10px 16px;
                }

                .upload {
                    padding: 0;
                }
                
                .drop-zone {
                    font-weight: bold;
                    text-align: center;
                    padding: 1em 0;
                    margin: 1em 0;
                    color: #555;
                    border: 2px dashed #555;
                    border-radius: 7px;
                    cursor: pointer;
                    transition: all 0.2s ease-in-out;
                }

                .drop-zone.dragover {
                    color: #f00;
                    border-color: #f00;
                    border-style: solid;
                    box-shadow: inset 0 3px 4px #888;
                }
            </style>
            <button class="mui-btn mui-btn--small mui-btn--primary upload">
                <label>
                    ${this.label}
                    <input type="file" id="fileselect" name="fileselect[]" @change=${this._selectFiles} />
                </label>
            </button>
            <div
                    class="drop-zone"
                    @dragover=${this._handleDragOver}
                    @dragleave=${this._handleDragLeave}
                    @drop=${this._handleDrop}
            >
                ${this._projectedHTML}
            </div>
        `;
    }

    _handleDragOver(event) {
        event.preventDefault(); // This is necessary to allow a drop.
        event.target.classList.add('dragover');
    }

    _handleDragLeave(event) {
        event.target.classList.remove('dragover');
    }

    _handleDrop(event) {
        event.preventDefault(); // Prevent file from being opened by the browser.
        event.target.classList.remove('dragover');
        this._callback(event.dataTransfer.files);
    }

    _selectFiles(event) {
        this._callback(event.target.files);
    }

    _callback(files) {
        if (files.length) {
            // Dispatch a custom 'file-drop' event with the files in the detail property.
            this.dispatchEvent(new CustomEvent('file-drop', {
                detail: {files},
                bubbles: true,
                composed: true
            }));
        }
    }
}
