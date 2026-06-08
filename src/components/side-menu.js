import {css, html} from "lit"
import {customElement, state} from "lit/decorators.js"

import {hideLoadingOverlay, showLoadingOverlay} from "../utils/feedback.js";
import {APP_MENU} from "../app/app-menu.js";
import {EwfElement} from "./ewf-element.js";

@customElement('side-menu')
class SideMenu extends EwfElement {

    @state() accessor activeMenu;
    loaded = []

    static styles = css`
        ul {
            list-style: none;
            padding-left: 0;
        }

        strong {
            display: block;
            padding: 15px 22px;
        }

        strong + ul > li {
            padding-left: 32px;
        }

        a {
            display: block;
            padding: 8px 12px;
            color: inherit;
            text-decoration: none;
        }
        a:hover {
            background-color: #F2F2F2;
            text-decoration: none;
        }

        a:focus,
        a:focus-visible {
            text-decoration: none;
            outline: none;
        }

        a.active {
            background-color: #FAFAFA;
            position: relative;
            font-weight: 600;
        }

        a.active::after {
            content: '';
            position: absolute;
            top: 50%;
            right: 0;
            transform: translateY(-50%);
            border-style: solid;
            border-width: 12px 12px 12px 0;
            border-color: transparent #2196F3 transparent transparent;
        }

        .menu-icon {
            margin-right: 20px;
            width: 1.5em;
            height: 1.5em;
            line-height: 0;
            color: currentColor;
            flex: none;
            display: inline-block;
            vertical-align: middle;
        }

        .menu-icon svg {
            width: 100%;
            height: 100%;
            display: block;
        }
    `

    render() {
        return html`
            <ul>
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
        return Object.entries(item).map(([route, menuEntry]) => {
            if (menuEntry.enabled === undefined || menuEntry?.enabled()) {
                return html`
                    <li>
                        <a id="menu-${route}" href="#${route}" class="${this.activeMenu === route ? 'active' : ''}">
                            ${menuEntry.icon ? html`<span class="menu-icon mui--align-middle" aria-hidden="true">${menuEntry.icon}</span>` : ''}${menuEntry.label}
                        </a>
                    </li>`
            }
            return ''
        })
    }

    _getMenuEntry(route, obj)  {
        for (const [key, value] of Object.entries(obj)) {
            if (key === route) return value
            if (value instanceof Object) {
                const panel = this._getMenuEntry(route, value)
                if (panel) return panel
            }
        }
        return null
    }

    setActiveMenu(route) {
        this.activeMenu = route
    }

    showPanel(route) {
        const menuEntry = this._getMenuEntry(route, APP_MENU)
        const panel = menuEntry?.panel
        return typeof panel === 'function' ? panel(menuEntry) : panel
    }

    ensureLoadedForRoute(route) {
        const group = this._getMenuEntry(route, APP_MENU).group
        if (group && !this.loaded.includes(group)) {
            return showLoadingOverlay('Loading...')
                .then(() => import((`../app/${group}-imports.js`)))
                .then(() => {
                    this.loaded.push(group)
                })
                .finally(() => {
                    hideLoadingOverlay()
                })
        }
        return Promise.resolve()
    }
}