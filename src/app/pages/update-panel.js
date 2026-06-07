import { html } from 'lit'
import { customElement, state } from 'lit/decorators.js'
import '../../components/filedrag.js'
import { post, showAlert, showConfirm } from '../../utils/feedback.js'
import { EwfElement } from '../../components/ewf-element.js'

@customElement('update-panel')
class UpdatePanel extends EwfElement {
    @state() accessor progress = 0
    @state() accessor progressText = ''

    flashTimer = null

    constructor() {
        super()
        this._completeHandler = this._completeHandler.bind(this)
        this._progressHandler = this._progressHandler.bind(this)
        this._errorHandler = this._errorHandler.bind(this)
        this._abortHandler = this._abortHandler.bind(this)
    }

    disconnectedCallback() {
        this._clearFlashTimer()
        super.disconnectedCallback()
    }

    render() {
        return html`
            <div class="mui-panel mui--text-title">Firmware Update</div>
            <div class="mui-panel">
                <p>
                    Select the correct
                    <!-- FEATURE:IS_8285 -->
                    <strong>firmware.bin.gz</strong>
                    <!-- /FEATURE:IS_8285 -->
                    <!-- FEATURE:NOT IS_8285 -->
                    <strong>firmware.bin</strong>
                    <!-- /FEATURE:NOT IS_8285 -->
                    for your platform otherwise a bad flash may occur.
                    If this happens you will need to recover via USB/Serial. You may also download the <a
                        href="firmware.bin" title="Click to download firmware">currently running firmware</a>.
                </p>
                <file-drop id="firmware-upload" label="Select firmware file" @file-drop="${this._fileSelectHandler}">or drop firmware file here</file-drop>
                <br/>
                <h3 id="status">${this.progressText}</h3>
                <progress id="progressBar" value="0" max="100" style="width:100%;" .value="${this.progress}"></progress>
            </div>
        `
    }

    _fileSelectHandler(e) {
        const file = e.detail.files?.[0]
        if (!file) return

        // ESP32 expects .bin, ESP8285 RX expect .bin.gz
        const fileExt = file.name.split('.').pop()?.toLowerCase()
        let expectedFileExt
        let expectedFileExtDesc
        // FEATURE:IS_8285
        expectedFileExt = 'gz'
        expectedFileExtDesc = '.bin.gz file. <br />Do NOT decompress/unzip/extract the file!'
        // /FEATURE:IS_8285
        // FEATURE:NOT IS_8285
        expectedFileExt = 'bin'
        expectedFileExtDesc = '.bin file.'
        // /FEATURE:NOT IS_8285

        if (fileExt === expectedFileExt) {
            this._uploadFile(file)
        } else {
            showAlert('error', 'Incorrect File Format', 'You selected the file &quot;' + file.name.toString() + '&quot;.<br />The firmware file must be a ' + expectedFileExtDesc)
        }
    }

    _uploadFile(file) {
        this._clearFlashTimer()
        this._resetProgress()

        post('/update', file, {
            onprogress: this._progressHandler,
            onload: this._completeHandler,
            onerror: this._errorHandler,
            onabort: this._abortHandler,
        })
    }

    _progressHandler(event) {
        if (!event?.total) return
        const percent = Math.min(100, Math.max(0, Math.round((event.loaded / event.total) * 100)))
        this.progress = percent
        this.progressText = percent + '% uploaded... please wait'
    }

    _parseResponse(request, fallbackMessage) {
        try {
            return JSON.parse(request?.responseText || '{}')
        } catch {
            return { status: 'error', msg: fallbackMessage }
        }
    }

    _completeHandler(request) {
        this._clearFlashTimer()
        this._resetProgress()

        const responseData = this._parseResponse(request, 'Invalid update response from device')
        if (responseData.status === 'ok') {
            this._showFlashingProgress(responseData.msg)
        } else if (responseData.status === 'mismatch') {
            this._confirmForceUpdate(responseData.msg)
        } else {
            this._showAlert('error', 'Update Failed', responseData.msg || 'Unknown update response')
        }
    }

    _errorHandler(request) {
        return this._showAlert('error', 'Update Failed', request?.responseText || 'Request failed')
    }

    _abortHandler(request) {
        return this._showAlert('info', 'Update Aborted', request?.responseText || 'Request was aborted')
    }

    _resetProgress() {
        this.progressText = ''
        this.progress = 0
    }

    _clearFlashTimer() {
        if (this.flashTimer) {
            clearInterval(this.flashTimer)
            this.flashTimer = null
        }
    }

    _showAlert(type, title, message) {
        this._clearFlashTimer()
        this._resetProgress()
        return showAlert(type, title, message)
    }

    _showFlashingProgress(message) {
        this._clearFlashTimer()

        let percent = 0
        this.flashTimer = setInterval(() => {
            // FEATURE:IS_8285
            percent = percent + 1
            // /FEATURE:IS_8285
            // FEATURE:NOT IS_8285
            percent = percent + 2
            // /FEATURE:NOT IS_8285

            if (percent >= 100) {
                percent = 100
            }

            this.progress = percent
            this.progressText = percent + '% flashed... please wait'
            if (percent >= 100) {
                this._clearFlashTimer()
                this._showAlert('success', 'Update Succeeded', message)
            }
        }, 100)
    }

    _confirmForceUpdate(message) {
        showConfirm('Targets Mismatch', message, 'Flash anyway', 'Cancel').then((action) => {
            if (action !== 'confirm') return
            const requestData = new FormData()
            requestData.append('action', action)
            post('/forceupdate', requestData, {
                onload: (xhr) => {
                    const response = this._parseResponse(xhr, 'Invalid force-update response from device')
                    this._showAlert('info', 'Force Update', response.msg || 'Force update completed')
                },
                onerror: () => {
                    this._showAlert('error', 'Force Update', 'An error occurred trying to force the update')
                }
            })
        })
    }
}
