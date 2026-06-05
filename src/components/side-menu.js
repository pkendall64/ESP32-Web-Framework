import {html, LitElement} from "lit"
import {customElement, query} from "lit/decorators.js"

import {hideLoadingOverlay, showLoadingOverlay} from "../utils/feedback.js";
import {APP_MENU} from "../app-menu/app-menu.js";

@customElement('side-menu')
class SideMenu extends LitElement {

    @query("ul") accessor groups

    loaded = []

    createRenderRoot() {
        return this
    }

    render() {
        return html`
            <ul style="padding: 0">
                ${this._generateMenu()}
            </ul>
        `
    }

    _generateMenu() {
        return Object.entries(APP_MENU).map((item) => {
            return html`
                <li>
                    <strong>${item[0]}</strong>
                    <ul>
                        ${this._generateMenuItem(item[1])}
                    </ul>
                </li>
                `
            })
    }

    _generateMenuItem(item) {
        return Object.entries(item).map(x => {
            if (!x[1].enabled || x[1]?.enabled())
                return html`<li><a id="menu-${x[0]}" href="#${x[0]}"><span class="mui--align-middle icon--symbols icon--symbols--${x[0]}"></span>${x[1].label}</a></li>`
            return ''
        })
    }

    _getMenuEntry(route, obj)
    {
        for (const [key, value] of Object.entries(obj)) {
            if (key === route) return value
            if (value instanceof Object) {
                const panel = this._getMenuEntry(route, value)
                if (panel) return panel
            }
        }
        return null
    }

    showPanel(route) {
        return this._getMenuEntry(route, APP_MENU)?.panel
    }

    ensureLoadedForRoute(route) {
        const group = this._getMenuEntry(route, APP_MENU).group
        if (group && !this.loaded.find(x => x.value === group)) {
            return showLoadingOverlay('Loading...')
                .then(() => import((`../app-menu/${group}-imports.js`)))
                .finally(() => {
                    hideLoadingOverlay()
                    this.loaded.push(group)
                })
        }
        return Promise.resolve()
    }
}