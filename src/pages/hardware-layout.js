import {html, LitElement, nothing} from 'lit'
import {customElement, state} from 'lit/decorators.js'
import {loadJSON, postWithFeedback, saveJSONWithReboot} from '../utils/feedback.js'
import '../components/filedrag.js'
import HARDWARE_SCHEMA from '../utils/hardware-schema.js'
import {_arrayInput, _floatInput, _intInput, _uintInput} from "../utils/libs.js"

@customElement('hardware-layout')
export class HardwareLayout extends LitElement {

    @state() accessor customised = false
    @state() accessor loadedHardwareJson = null
    @state() accessor currentHardwareJson = '{}'
    loadPromise = null

    createRenderRoot() {
        this._onFormEdited = this._onFormEdited.bind(this)
        return this
    }

    render() {
        return html`
            <style>
                img.icon-input {
                    content: url("data:image/svg+xml,%3C%3Fxml version='1.0' encoding='UTF-8'%3F%3E%3Csvg width='700pt' height='700pt' version='1.1' viewBox='0 0 700 700' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='m326.67 46.668h46.664v260.54l140-140 32.996 32.992-196.33 196.33-196.33-196.33 32.996-32.992 140 140zm210 396.66v-93.332h46.664v140h-466.66v-140h46.664v93.332z' fill='%2312B0FB' fill-rule='evenodd'/%3E%3C/svg%3E%0A");
                    display: block;
                    height: 1.5em;
                    width: 1.5em;
                    float: right;
                }

                img.icon-output {
                    content: url("data:image/svg+xml,%3C%3Fxml version='1.0' encoding='UTF-8'%3F%3E%3Csvg width='700pt' height='700pt' version='1.1' viewBox='0 0 700 700' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='m373.33 396.67h-46.664v-283.88l-140 140-32.996-32.992 196.33-196.33 196.33 196.33-32.996 32.992-140-140zm163.34 46.664v-93.332h46.664v140h-466.66v-140h46.664v93.332z' fill='%2371D358' fill-rule='evenodd'/%3E%3C/svg%3E%0A");
                    display: block;
                    height: 1.5em;
                    width: 1.5em;
                    float: right;
                }

                img.icon-analog {
                    content: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cg fill='none' stroke='%23ff9800' stroke-width='4'%3E%3Cpath d='M8 52V12M56 52V12M8 22h12l8 20h8l8-14h12'/%3E%3C/g%3E%3C/svg%3E");
                    display: block;
                    height: 1.5em;
                    width: 1.5em;
                    float: right;
                }

                img.icon-pwm {
                    content: url("data:image/svg+xml,%3Csvg width='400' height='400' xmlns='http://www.w3.org/2000/svg'%3E%3Cg stroke='%23C462DD' stroke-width='10' stroke-linecap='undefined' stroke-linejoin='undefined' fill='none'%3E%3Cline y2='318' x2='2' y1='318' x1='106'/%3E%3Cline y2='74' x2='105' y1='323.00001' x1='105'/%3E%3Cline y2='79' x2='254.00001' y1='79' x1='106'/%3E%3Cline y2='323' x2='249' y1='79' x1='249'/%3E%3Cline y2='318' x2='248' y1='318' x1='320'/%3E%3Cline y2='317' x2='315' y1='77' x1='315'/%3E%3Cline y2='77' x2='310' y1='77' x1='377'/%3E%3Cline y2='78' x2='372' y1='322.00001' x1='372'/%3E%3Cline y2='317' x2='371' y1='317' x1='399'/%3E%3C/g%3E%3C/svg%3E");
                    display: block;
                    height: 1.5em;
                    width: 1.5em;
                    float: right;
                }
            </style>
            <div class="hardware-layout">
                <div class="mui-panel mui--text-title">Hardware Layout</div>
                <div class="mui-panel">
                    Upload target configuration (remember to press "Save Target Configuration" at the bottom of the page):
                    <p>
                    <file-drop id="filedrag" label="Upload" @file-drop=${this._onFileDrop}>or drop files here</file-drop>
                </div>
                <div class="mui-panel">
                    <div class="mui-panel warning-bg hardware-customised-warning" ?hidden="${!this.customised}">
                        This hardware configuration has been customized. This can be safely ignored if this is a custom hardware
                        build or for testing purposes.<br>
                        You can <a download href="/hardware.json">download</a> the configuration or
                        <a href="/reset?hardware" @click="${postWithFeedback('Hardware Configuration Reset', 'Reset failed', '/reset?hardware')}">reset</a>
                        to pre-configured defaults and reboot.
                    </div>
                    <form id="upload_hardware" class="mui-form"
                          @input=${this._onFormEdited}
                          @change=${this._onFormEdited}>
                        ${this._renderTable()}
                        <br>
                        <input type="button" name="_ignore" value="Save Target Configuration"
                               class="mui-btn mui-btn--primary" @click=${this._submitConfig}
                               ?disabled=${this._isSaveDisabled()} />
                    </form>
                </div>
            </div>
        `
    }

    _renderTable() {
        return html`
            <table>
                <tbody>
                ${this.constructor.SCHEMA.map(section => html`
                    <tr>
                        <td colspan="4"><b>${section.title}</b></td>
                    </tr>
                    ${section.rows.map(row => html`
                        <tr>
                            <td width="30"></td>
                            <td>${row.label}${this._renderIcon(row.icon)}</td>
                            <td>${this._renderField(row)}</td>
                            <td>${row.desc || ''}</td>
                        </tr>
                    `)}
                `)}
                </tbody>
            </table>
        `
    }

    _renderIcon(icon) {
        if (!icon) return html``
        if (icon === 'input-output') {
            return html`<img class="icon-input"/><img class="icon-output"/>`
        }
        return html`<img class="icon-${icon}"/>`
    }

    _renderField(row) {
        switch (row.type) {
            case 'checkbox':
                return html`<input id="${row.id}" name="${row.id}" type="checkbox"/>`
            case 'select':
                return html`<select id="${row.id}" name="${row.id}">
                    ${row.options?.map(opt => html`
                        <option value="${opt.value}">${opt.label}</option>`)}
                </select>`
            case 'float':
                return html`<input id="${row.id}" name="${row.id}" size=${row.size ?? 10} maxlength=${row.size ?? 10} type="text" @keypress="${_floatInput}"/>`
            case 'int':
                return html`<input id="${row.id}" name="${row.id}" size=${row.size ?? 3} maxlength=${row.size ?? 3} type="text" @keypress="${_intInput}"/>`
            case 'uint':
                return html`<input id="${row.id}" name="${row.id}" size=${row.size ?? 3} maxlength=${row.size ?? 3} type="text" @keypress="${_uintInput}"/>`
            case 'array':
                return html`<input id="${row.id}" name="${row.id}" size=${row.size ?? nothing} maxlength=${row.size ?? nothing} type="text" class="array"  @keypress="${_arrayInput}"/>`
        }
    }

    connectedCallback() {
        super.connectedCallback()
        // Add tooltips to icon classes after first paint
        setTimeout(() => this._initTooltips(), 0)
        this.pageReady()
    }

    pageReady() {
        if (!this.loadPromise) {
            this.loadPromise = this.updateComplete
                .then(() => loadJSON('/hardware.json', 'Failed to load hardware configuration.'))
                .then((data) => {
                    this.customised = !!data.customised
                    this._updateHardwareSettings(data)
                    this.loadedHardwareJson = this.currentHardwareJson
                }, (error) => {
                    this.loadPromise = null
                    throw error
                })
        }
        return this.loadPromise
    }

    _field(id) {
        return document.getElementById(id)
    }

    _initTooltips() {
        const add = (cls, label) => {
            const images = this.querySelectorAll('.' + cls)
            images.forEach(i => i.setAttribute('title', label))
        }
        add('icon-input', 'Digital Input')
        add('icon-output', 'Digital Output')
        add('icon-analog', 'Analog Input')
        add('icon-pwm', 'PWM Output')
    }

    _onFileDrop(e) {
        const files = e.detail.files
        const form = this._field('upload_hardware')
        if (form) form.reset()
        for (const file of files) {
            const reader = new FileReader()
            reader.onload = (ev) => {
                const data = JSON.parse(ev.target.result)
                this._updateHardwareSettings(data)
            }
            reader.readAsText(file)
        }
    }

    _updateHardwareSettings(data) {
        for (const [key, value] of Object.entries(data)) {
            const el = this._field(key)
            if (el) {
                if (el.type === 'checkbox') {
                    el.checked = !!value
                } else {
                    if (Array.isArray(value)) el.value = value.toString()
                    else el.value = value
                }
            }
        }
        this.currentHardwareJson = this._serializeCurrentConfig()
    }

    _submitConfig() {
        const body = this.currentHardwareJson
        // Use shared helper that prompts for reboot on success
        saveJSONWithReboot('Upload Succeeded', 'Upload Failed', '/hardware.json', {...JSON.parse(body), "customised": true}, () => {
            this.loadedHardwareJson = body
        })
        return false
    }

    _onFormEdited() {
        this.currentHardwareJson = this._serializeCurrentConfig()
    }

    _serializeCurrentConfig() {
        const form = this._field('upload_hardware')
        if (!form) return '{}'
        const formData = new FormData(form)
        return JSON.stringify(Object.fromEntries(formData), (k, v) => {
            if (v === '') return undefined
            const el = this._field(k)
            if (el && el.type === 'checkbox') {
                return v === 'on'
            }
            if (el && el.classList.contains('array')) {
                const arr = v.split(',').map((element) => Number(element))
                return arr.length === 0 ? undefined : arr
            }
            return isNaN(v) ? v : +v
        })
    }

    _isSaveDisabled() {
        if (this.loadedHardwareJson === null) return true
        return this.currentHardwareJson === this.loadedHardwareJson
    }

    checkChanged() {
        return !this._isSaveDisabled()
    }
}

HardwareLayout.SCHEMA = HARDWARE_SCHEMA
