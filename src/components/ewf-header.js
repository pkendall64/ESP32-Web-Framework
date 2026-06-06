import { css, html, LitElement, svg } from 'lit'
import { customElement } from 'lit/decorators.js'
import { sharedCssLinks } from './allcss.js'

@customElement('ewf-header')
export class EwfHeader extends LitElement {

    static styles = css`
        .app-header {
            align-items: center;
            display: flex;
            padding-left: 16px;
        }

        .app-header-meta {
            padding-left: 15px;
        }
    `

    menuIcon = svg`<svg width="40" height="40" viewBox="0 0 512 512"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-miterlimit="10" stroke-width="48" d="M88 152h336M88 256h336M88 360h336"/></svg>`

    render() {
        return html`
            ${sharedCssLinks}
            <header class="app-header mui--appbar-height">
                <a class="mui--align-middle sidedrawer-toggle mui--visible-xs-inline-block mui--visible-sm-inline-block js-show-sidedrawer"
                   @click="${() => this.showSidedrawer(true)}">${this.menuIcon}</a>
                <a class="mui--align-middle sidedrawer-toggle mui--hidden-xs mui--hidden-sm js-hide-sidedrawer"
                   @click="${() => this.showSidedrawer(false)}">${this.menuIcon}</a>
                <div class="app-header-meta">
                    <slot></slot>
                </div>
            </header>
        `
    }

    showSidedrawer(show) {
        const event = new CustomEvent('show-side-drawer', {
            detail: { show },
            bubbles: true,
            composed: true
        });
        this.dispatchEvent(event);
    }
}
