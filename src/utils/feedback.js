import { html, render } from 'lit'
import { overlay } from './overlay.js'
import { openAlertDialog } from '../components/alert-dialog.js'

export async function showLoadingOverlay(message) {
  const overlayEl = overlay('on', {keyboard: false, static: true})
  render(html`
    <style>
      .loading-overlay {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
        width: 100%;
        padding: 24px;
        pointer-events: none;
      }

      .loading-panel {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 18px;
        background: rgba(255, 255, 255, 0.88);
        border-radius: 8px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
        color: #555;
      }

      .loading-spinner {
        position: static;
        right: auto;
        flex: 0 0 28px;
        background-color: transparent;
      }

      .loading-message {
        font-weight: 600;
      }
    </style>
    <div class="loading-overlay">
      <div class="loading-panel">
        <div class="loader loading-spinner"></div>
        <span class="loading-message">${message}</span>
      </div>
    </div>
  `, overlayEl)
  overlayEl?.classList.add('loading-active')
  await new Promise(requestAnimationFrame)
}

export function hideLoadingOverlay() {
  overlay('off')
}

export function showAlert(type, title, message) {
  return openAlertDialog({ type, title, message })
}

export function showConfirm(title, message, confirmText = 'OK', cancelText = 'Cancel') {
  return openAlertDialog({ type: 'question', title, message, confirmText, cancelText })
}

export async function loadJSON(url, errorMessage = 'Failed to load data', headers = {}) {
  const response = await fetch(url, {headers})
  if (!response.ok) {
    const text = await response.text()
    throw new Error(text || errorMessage)
  }
  return await response.json()
}

// Generic POST helper that can send JSON, FormData, or file uploads (no UI side-effects)
export function post(url, data, { headers = {}, timeoutMs = 0, onprogress, onload, onerror, onabort, ontimeout } = {}) {
  const xhr = new XMLHttpRequest()
  if (timeoutMs > 0) xhr.timeout = timeoutMs
  if (onprogress) xhr.upload.addEventListener('progress', onprogress, false)
  if (onerror) xhr.addEventListener('error', () => onerror(xhr), false)
  if (onabort) xhr.addEventListener('abort', () => onabort(xhr), false)
  if (ontimeout) xhr.addEventListener('timeout', () => ontimeout(xhr), false)
  xhr.onreadystatechange = function () {
    if (xhr.readyState === 4) {
      if (xhr.status === 200) {
        if (onload) onload(xhr)
      } else {
        if (onerror) onerror(xhr)
      }
    }
  }
  xhr.open('POST', url, true)
  if ((typeof File !== 'undefined') && (data instanceof File)) {
    xhr.setRequestHeader('X-FileSize', data.size)
    for (const [k, v] of Object.entries(headers)) {
      xhr.setRequestHeader(k, v)
    }
    const formdata = new FormData()
    formdata.append('upload', data, data.name)
    xhr.send(formdata)
    return xhr
  }
  const isFormData = (typeof FormData !== 'undefined') && (data instanceof FormData)
  if (!isFormData) {
    // default to JSON unless caller supplied explicit Content-Type
    xhr.setRequestHeader('Content-Type', headers['Content-Type'] || 'application/json')
  }
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() !== 'content-type') xhr.setRequestHeader(k, v)
  }
  const payload = isFormData ? data : (typeof data === 'string' ? data : JSON.stringify(data))
  xhr.send(payload)
  return xhr
}

// Helper to post JSON and then show reboot prompt on success
export function saveJSONWithReboot(title, errorTitle, url, changes, successCB) {
  post(url, changes, {
    onload: async () => {
      let message
      if (successCB) message = successCB()
      const res = await showConfirm(title, message || 'Reboot to take effect', 'Reboot', 'Close')
      if (res === 'confirm') {
        // fire-and-forget reboot
        const r = new XMLHttpRequest()
        r.open('POST', '/reboot')
        r.setRequestHeader('Content-Type', 'application/json')
        r.send()
      }
    },
    onerror: async (xhr) => {
      await showAlert('error', errorTitle, xhr.responseText || 'Request failed')
    }
  })
}

export function postWithFeedback(title, errorMsg, url, getdata, success) {
  return function (e) {
    e.stopPropagation()
    e.preventDefault()
    post(url, getdata ? getdata() : null, {
      onload: async (xhr) => {
        if (success) success()
        await showAlert('info', title, xhr.responseText)
      },
      onerror: async () => {
        await showAlert('error', title, errorMsg)
      }
    })
  }
}

