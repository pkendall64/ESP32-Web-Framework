import {css, html} from "lit"
import {customElement, query, state} from "lit/decorators.js"

import {hideLoadingOverlay, showLoadingOverlay} from "../utils/feedback.js";
import {APP_MENU} from "../app-menu/app-menu.js";
import {EwfElement} from "./ewf-element.js";

@customElement('side-menu')
class SideMenu extends EwfElement {

    @state() accessor activeMenu;
    @query("ul") accessor groups
    loaded = []

    static styles = css`
        ul {
            list-style: none;
        }

        > ul {
            padding-left: 0;
        }

        > ul > li:first-child {
            padding-top: 15px;
        }

        strong {
            display: block;
            padding: 15px 22px;
            cursor: pointer;
        }

        strong:hover {
            background-color: #E0E0E0;
        }

        strong + ul > li {
            padding: 0;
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
            width: 0;
            height: 0;
            border-style: solid;
            border-width: 12px 12px 12px 0;
            border-color: transparent #2196F3 transparent transparent;
            z-index: 1;
        }
    `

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
            console.log(x[0], x[1].enabled)
            if (x[1].enabled !== undefined) console.log(x[1].enabled())
            if (x[1].enabled === undefined || x[1]?.enabled()) {
                return html`
                    <li>
                        <a id="menu-${x[0]}" href="#${x[0]}" class="${this.activeMenu === x[0] ? 'active' : ''}">
                        <span class="mui--align-middle icon--symbols icon--symbols--${x[0]}"></span>${x[1].label}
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