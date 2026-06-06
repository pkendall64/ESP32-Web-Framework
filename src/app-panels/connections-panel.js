import { css, html } from 'lit'
import { customElement, state } from 'lit/decorators.js'
import { elrsState, saveConfig } from '../app-state/state.js'
import { postWithFeedback } from '../utils/feedback.js'
import { EwfElement } from '../components/ewf-element.js'

export const PWM_MODE_SERIAL = 10
export const PWM_MODE_SERIAL2RX = 14
export const PWM_MODE_SERIAL2TX = 15

const PWM_CHANNEL_OPTIONS = [
    'ch1', 'ch2', 'ch3', 'ch4',
    'ch5 (AUX1)', 'ch6 (AUX2)', 'ch7 (AUX3)', 'ch8 (AUX4)',
    'ch9 (AUX5)', 'ch10 (AUX6)', 'ch11 (AUX7)', 'ch12 (AUX8)',
    'ch13 (AUX9)', 'ch14 (AUX10)', 'ch15 (AUX11)', 'ch16 (AUX12)'
]

const PWM_FAILSAFE_MODE_OPTIONS = ['Set Position', 'No Pulses', 'Last Position']
const PWM_BASE_MODE_OPTIONS = ['50Hz', '60Hz', '100Hz', '160Hz', '333Hz', '400Hz', '10KHzDuty', 'On/Off']

@customElement('connections-panel')
class ConnectionsPanel extends EwfElement {
    @state() accessor pwmDraft = []

    pinRxIndex = undefined
    pinTxIndex = undefined

    static styles = css`
        .connections-panel-root { container-type: inline-size; }

        .connections-panel-root .connections-mobile-warning { display: none; }

        .connections-mobile-title { margin-bottom: 8px; }

        /* If the container is too narrow in terms of characters, show the warning and hide the table */
        @container (max-width: 80ch) {
            .connections-panel-root .connections-mobile-warning { display: block; }
            .connections-panel-root .connections-panel { display: none !important; }
        }

        /* Fallback for browsers without container queries: use an em-based viewport rule */
        @supports not (container-type: inline-size) {
            @media (max-width: 48em) {
                .connections-panel-root .connections-mobile-warning { display: block; }
                .connections-panel-root .connections-panel { display: none !important; }
            }
        }

        .fixed-column {
            width: 20px;
            padding-left: 4px !important;
            padding-right: 4px !important;
        }

        .compact {
            padding-left: 10px !important;
            padding-right: 10px !important;
            padding-top: 5px !important;
            margin-bottom: 5px !important;
        }

        .pwmpnl { min-width: fit-content; }
        .pwmtbl table { overflow-x: auto; }
        .pwmtbl th {
            text-align: center;
            font-weight: bold;
        }

        .pwmtbl td { text-align: center; }

        .pwmitm {
            min-width: 6em;
            white-space: nowrap;
            width: fit-content;
        }
    `

    connectedCallback() {
        super.connectedCallback()
        this._initializeDraft()
    }

    updated() {
        if (!this.pwmDraft.length) {
            this._initializeDraft()
        }
    }

    render() {
        return html`
            <div class="connections-panel-root">
                <div class="mui-panel mui--text-title">PWM Pin Functions</div>
                <div class="mui-panel warning-bg connections-mobile-warning">
                    <div class="mui--text-title connections-mobile-title">Rotate to landscape</div>
                    <p>
                        The connections panel is too wide for small screens in portrait mode. Please rotate your device to
                        landscape mode to view and edit the settings.
                    </p>
                </div>
                <div class="mui-panel connections-panel">
                    Set PWM output mode and failsafe positions.
                    <form>
                        <div class="mui-panel pwmpnl">
                            <table class="pwmtbl mui-table">
                                <thead>
                                <tr>
                                    <th class="fixed-column">Output</th><th class="mui--text-center fixed-column">Features</th><th>Mode</th><th>Input</th><th class="mui--text-center fixed-column">Invert</th><th class="mui--text-center fixed-column">Stretch</th><th class="mui--text-center fixed-column pwmitm">Failsafe Mode</th><th class="mui--text-center fixed-column pwmitm">Failsafe Pos</th>
                                </tr>
                                </thead>
                                <tbody>
                                    ${this._renderConnectionPins()}
                                </tbody>
                            </table>
                        </div>
                        <div>
                            <button class="mui-btn mui-btn--small mui-btn--primary"
                                    ?disabled=${!this.checkChanged()}
                                    @click="${this._savePwmConfig}">Save</button>
                            ${elrsState.options.customised ? html`
                                <button class="mui-btn mui-btn--small mui-btn--danger mui--pull-right"
                                        @click="${postWithFeedback('Reset PWM Configuration', 'An error occurred resetting the configuration', '/reset?config', null)}"
                                >
                                    Reset to defaults
                                </button>
                            ` : ''}
                        </div>
                    </form>
                    <div class="mui-divider"></div>
                    <ul>
                        <li><b>Output:</b> Receiver output pin</li>
                        <li><b>Features:</b> If an output is capable of supporting another function, that is indicated
                            here
                        </li>
                        <li><b>Mode:</b> Output frequency, 10KHz 0-100% duty cycle, binary On/Off, DShot, Serial, or I2C
                            (some options are pin dependant)
                            <ul>
                                <li>When enabling serial pins, be sure to select the <b>Serial Protocol</b> below and <b>UART
                                    baud</b> on the <b><a href="#serial">Serial</a></b> page in the menu
                                </li>
                            </ul>
                        </li>
                        <li><b>Input:</b> Input channel from the handset</li>
                        <li><b>Invert:</b> Invert input channel position</li>
                        <li><b>Stretch:</b> Stretch pulse width from mode limits to 500-2500us</li>
                        <li><b>Failsafe</b>
                            <ul>
                                <li>"Set Position" sets the servo to an absolute "Failsafe Pos"
                                    <ul>
                                        <li>Does not use "Invert" or "Stretch" flags</li>
                                        <li>Will be converted to binary for "On/Off" mode (>1500us = HIGH)</li>
                                    </ul>
                                </li>
                                <li>"No Pulses" stops sending pulses
                                    <ul>
                                        <li>Unpowers servos</li>
                                        <li>May disarm ESCs</li>
                                    </ul>
                                </li>
                                <li>"Last Position" continues sending last received channel position</li>
                            </ul>
                        </li>
                    </ul>
                </div>
            </div>
        `
    }

    _initializeDraft() {
        if (this.pwmDraft.length) return
        if (!Array.isArray(elrsState.config?.pwm) || !elrsState.config.pwm.length) return

        this.pinRxIndex = undefined
        this.pinTxIndex = undefined

        const nextDraft = elrsState.config.pwm.map((item, index) => {
            const failsafe = (item.config & 2047) + 476 // 11 bits
            const ch = (item.config >> 11) & 15 // 4 bits
            const inv = ((item.config >> 15) & 1) === 1
            const mode = (item.config >> 16) & 15 // 4 bits
            const stretch = ((item.config >> 20) & 1) === 1
            const failsafeMode = (item.config >> 22) & 3 // 2 bits
            const features = item.features

            if (features & 1) this.pinRxIndex = index
            if (features & 2) this.pinTxIndex = index

            return { ch, inv, mode, stretch, failsafeMode, failsafe, features }
        })

        this.pwmDraft = this._normalizeLinkedSerial(nextDraft)
    }

    _normalizeLinkedSerial(rows) {
        if (this.pinRxIndex === undefined || this.pinTxIndex === undefined) return rows

        const next = rows.map((row) => ({ ...row }))
        const pinRx = next[this.pinRxIndex]
        const pinTx = next[this.pinTxIndex]
        if (!pinRx || !pinTx) return next

        if (Number(pinRx.mode) === PWM_MODE_SERIAL || Number(pinTx.mode) === PWM_MODE_SERIAL) {
            next[this.pinRxIndex] = { ...pinRx, mode: PWM_MODE_SERIAL }
            next[this.pinTxIndex] = { ...pinTx, mode: PWM_MODE_SERIAL }
        }

        return next
    }

    _enumSelectGenerate(id, val, arOptions, onchange, isOptionDisabled, disabled = false) {
        return html`
            <div class="mui-select compact">
                <select id="${id}" class="pwmitm" @change="${onchange}" .value=${String(val)} ?disabled=${disabled}>
                    ${arOptions.map((item, idx) => {
                        if (!item) return null
                        const optionDisabled = isOptionDisabled ? isOptionDisabled(idx) : false
                        return html`<option value="${idx}" ?disabled=${optionDisabled}>${item}</option>`
                    })}
                </select>
            </div>
        `
    }

    _generateFeatureBadges(features) {
        let str = []
        if (!!(features & 1)) str.push(html`<span style="color: #696969; background-color: #a8dcfa" class="badge">TX</span>`)
        else if (!!(features & 2)) str.push(html`<span style="color: #696969; background-color: #d2faa8" class="badge">RX</span>`)
        if ((features & 12) === 12) str.push(html`<span style="color: #696969; background-color: #fab4a8" class="badge">I2C</span>`)
        else if (!!(features & 4)) str.push(html`<span style="color: #696969; background-color: #fab4a8" class="badge">SCL</span>`)
        else if (!!(features & 8)) str.push(html`<span style="color: #696969; background-color: #fab4a8" class="badge">SDA</span>`)

        // Serial2
        if ((features & 96) === 96) str.push(html`<span style="color: #696969; background-color: #36b5ff" class="badge">Serial2</span>`)
        else if (!!(features & 32)) str.push(html`<span style="color: #696969; background-color: #36b5ff" class="badge">RX2</span>`)
        else if (!!(features & 64)) str.push(html`<span style="color: #696969; background-color: #36b5ff" class="badge">TX2</span>`)

        return str
    }

    _buildModeOptions(index, features) {
        const modes = [...PWM_BASE_MODE_OPTIONS]
        if (features & 16) {
            modes.push('DShot', 'DShot-3D')
        } else {
            modes.push(undefined, undefined)
        }

        if (index === this.pinRxIndex) {
            modes.push('Serial TX')
        } else if (index === this.pinTxIndex) {
            modes.push('Serial RX')
        } else {
            modes.push(undefined)
        }

        modes.push(features & 4 ? 'I2C SCL' : undefined)
        modes.push(features & 8 ? 'I2C SDA' : undefined)
        modes.push(undefined) // true PWM (not yet supported)
        modes.push(features & 32 ? 'Serial2 RX' : undefined)
        modes.push(features & 64 ? 'Serial2 TX' : undefined)

        return modes
    }

    _isLinkedSerialEnabled() {
        if (this.pinRxIndex === undefined || this.pinTxIndex === undefined) return false
        const pinRx = this.pwmDraft[this.pinRxIndex]
        const pinTx = this.pwmDraft[this.pinTxIndex]
        if (!pinRx || !pinTx) return false
        return Number(pinRx.mode) === PWM_MODE_SERIAL || Number(pinTx.mode) === PWM_MODE_SERIAL
    }

    _isModeOptionDisabled(index, value) {
        if (value <= PWM_MODE_SERIAL) return false
        return this.pwmDraft.some((row, other) => other !== index && Number(row.mode) === value)
    }

    _isModeSelectDisabled(index) {
        return index === this.pinTxIndex && this._isLinkedSerialEnabled()
    }

    _isRowControlDisabled(index) {
        const mode = Number(this.pwmDraft[index]?.mode)
        return mode >= PWM_MODE_SERIAL
    }

    _renderPwmRow({ index, row, modeOptions, controlsDisabled, failsafeVisible, callbacks }) {
        return html`
            <tr><td class="mui--text-center mui--text-title">${index + 1}</td>
            <td>${this._generateFeatureBadges(row.features)}</td>
            <td>${this._enumSelectGenerate(
                `pwm_${index}_mode`,
                row.mode,
                modeOptions,
                callbacks.onModeChange,
                callbacks.isModeOptionDisabled,
                callbacks.modeSelectDisabled
            )}</td>
            <td>${this._enumSelectGenerate(
                `pwm_${index}_ch`,
                row.ch,
                PWM_CHANNEL_OPTIONS,
                callbacks.onChannelChange,
                null,
                controlsDisabled
            )}</td>
            <td><div class="mui-checkbox mui--text-center"><input type="checkbox" id="pwm_${index}_inv" ?checked="${row.inv}" ?disabled=${controlsDisabled} @change=${callbacks.onInvertChange}></div></td>
            <td><div class="mui-checkbox mui--text-center"><input type="checkbox" id="pwm_${index}_stretch" ?checked="${row.stretch}" ?disabled=${controlsDisabled} @change=${callbacks.onStretchChange}></div></td>
            <td>${this._enumSelectGenerate(
                `pwm_${index}_fsmode`,
                row.failsafeMode,
                PWM_FAILSAFE_MODE_OPTIONS,
                callbacks.onFailsafeModeChange,
                null,
                controlsDisabled
            )}</td>
            <td><div class="mui-textfield compact"><input id="pwm_${index}_fs" .value=${String(row.failsafe)} size="6" class="pwmitm" ?disabled=${controlsDisabled || !failsafeVisible} style="display:${failsafeVisible ? 'block' : 'none'}" @input=${callbacks.onFailsafeChange} /></div></td></tr>
        `
    }

    _renderConnectionPins() {
        return this.pwmDraft.map((row, index) => {
            const modeOptions = this._buildModeOptions(index, row.features)
            const controlsDisabled = this._isRowControlDisabled(index)
            const failsafeVisible = Number(row.mode) < PWM_MODE_SERIAL && Number(row.failsafeMode) === 0

            const callbacks = {
                onModeChange: (e) => this._setMode(index, Number(e.target.value)),
                isModeOptionDisabled: (value) => this._isModeOptionDisabled(index, value),
                modeSelectDisabled: this._isModeSelectDisabled(index),
                onChannelChange: (e) => this._updateRow(index, { ch: Number(e.target.value) }),
                onInvertChange: (e) => this._updateRow(index, { inv: e.target.checked }),
                onStretchChange: (e) => this._updateRow(index, { stretch: e.target.checked }),
                onFailsafeModeChange: (e) => this._updateRow(index, { failsafeMode: Number(e.target.value) }),
                onFailsafeChange: (e) => this._updateRow(index, { failsafe: e.target.value }),
            }

            return this._renderPwmRow({ index, row, modeOptions, controlsDisabled, failsafeVisible, callbacks })
        })
    }

    _setMode(index, nextMode) {
        let next = this.pwmDraft.map((row, rowIndex) => rowIndex === index ? { ...row, mode: nextMode } : { ...row })

        if (this.pinRxIndex !== undefined && this.pinTxIndex !== undefined) {
            const txModeBefore = Number(next[this.pinTxIndex]?.mode)
            if (index === this.pinRxIndex && nextMode !== PWM_MODE_SERIAL && txModeBefore === PWM_MODE_SERIAL) {
                next = next.map((row, rowIndex) => rowIndex === this.pinTxIndex ? { ...row, mode: 0 } : row)
            }

            const rxMode = Number(next[this.pinRxIndex]?.mode)
            const txMode = Number(next[this.pinTxIndex]?.mode)
            if (rxMode === PWM_MODE_SERIAL || txMode === PWM_MODE_SERIAL) {
                next = next.map((row, rowIndex) => {
                    if (rowIndex === this.pinRxIndex || rowIndex === this.pinTxIndex) {
                        return { ...row, mode: PWM_MODE_SERIAL }
                    }
                    return row
                })
            }
        }

        this.pwmDraft = next
    }

    _updateRow(index, patch) {
        this.pwmDraft = this.pwmDraft.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row)
    }

    _clampFailsafe(value) {
        let failsafe = Number.parseInt(value, 10)
        if (Number.isNaN(failsafe)) failsafe = 476
        if (failsafe > 2523) failsafe = 2523
        if (failsafe < 476) failsafe = 476
        return failsafe
    }

    _rowToRaw(row) {
        const inChannel = Number(row.ch)
        const mode = Number(row.mode)
        const invert = row.inv ? 1 : 0
        const stretch = row.stretch ? 1 : 0
        const failsafeMode = Number(row.failsafeMode)
        const failsafe = this._clampFailsafe(row.failsafe)

        return (failsafeMode << 22) | (stretch << 20) | (mode << 16) | (invert << 15) | (inChannel << 11) | (failsafe - 476)
    }

    _rowsToRaw(rows) {
        return rows.map((row) => this._rowToRaw(row))
    }

    _getPwmFormData() {
        return this._rowsToRaw(this.pwmDraft)
    }

    _normalizeDraftFailsafe() {
        let changed = false
        const normalized = this.pwmDraft.map((row) => {
            const failsafe = this._clampFailsafe(row.failsafe)
            if (failsafe !== Number(row.failsafe)) {
                changed = true
                return { ...row, failsafe }
            }
            return row
        })

        if (changed) {
            this.pwmDraft = normalized
        }

        return normalized
    }

    _savePwmConfig(e) {
        e.preventDefault()
        const normalizedDraft = this._normalizeDraftFailsafe()
        const data = this._rowsToRaw(normalizedDraft)
        saveConfig({ pwm: data }, () => this.requestUpdate())
    }

    checkChanged() {
        const data = this._getPwmFormData()
        for (let i = 0; i < data.length; i++) {
            if (elrsState.config.pwm[i].config !== data[i]) {
                return true
            }
        }
        return false
    }
}
