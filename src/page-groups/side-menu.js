import {html, LitElement} from "lit"
import {customElement, query} from "lit/decorators.js"

import './advanced-group.js'
import './general-group.js'

@customElement('side-menu')
class SideMenu extends LitElement {

    @query("ul") accessor groups

    createRenderRoot() {
        return this
    }

    render() {
        return html`
            <ul style="padding: 0">
                <general-group></general-group>
                <advanced-group></advanced-group>
            </ul>
        `
    }

    showPanel(route) {
        if (this.groups) {
            for (let group of this.groups.children) {
                let panel = group.showPanel(route)
                if (panel) return panel
            }
        }
        return ''
    }

    ensureLoadedForRoute(route) {
        if (this.groups) {
            return Promise.all(Array.from(this.groups.children).map(g => g.load(route)))
        }
        return Promise.resolve()
    }
}