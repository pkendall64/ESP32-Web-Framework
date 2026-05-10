import {MenuGroup} from "../utils/menugroup.js";
import {html} from "lit";
import {elrsState} from "../utils/state.js";
import '../pages/info-panel.js'
import {customElement} from "lit/decorators.js";

@customElement('general-group')
class GeneralGroup extends MenuGroup {
    constructor() {
        super('general', ['binding', 'options', 'wifi', 'update', 'connections', 'serial', 'buttons', 'models'])
    }

    showPanel(route) {
        switch (route) {
            case 'info':
                return html`<info-panel></info-panel>`
            case 'binding':
                return html`<binding-panel></binding-panel>`
            case 'options':
                // FEATURE:IS_TX
                return html`<tx-options-panel></tx-options-panel>`
                // /FEATURE:IS_TX
                // FEATURE:NOT IS_TX
                return html`<rx-options-panel></rx-options-panel>`
            // /FEATURE:NOT IS_TX
            case 'wifi':
                return html`<wifi-panel></wifi-panel>`
            case 'update':
                return html`<update-panel></update-panel>`
            // FEATURE:NOT IS_TX
            case 'connections':
                return elrsState.config.pwm !== undefined ? html`<connections-panel></connections-panel>` : null
            case 'serial':
                return html`<serial-panel></serial-panel>`
            // /FEATURE:NOT IS_TX
            // FEATURE:IS_TX
            case 'buttons':
                return html`<buttons-panel></buttons-panel>`
            case 'models':
                return html`<models-panel></models-panel>`
            // /FEATURE:IS_TX
            default:
                return null
        }
    }

    render() {
        return html`
            <li>
                <strong>General</strong>
                <ul>
                    <li><a id="menu-info" href="#info"><span class="mui--align-middle icon--symbols icon--symbols--info"></span>Information</a></li>
                    <li><a id="menu-binding" href="#binding"><span class="mui--align-middle icon--symbols icon--symbols--bind"></span>Binding</a></li>
                    <li><a id="menu-options" href="#options"><span class="mui--align-middle icon--symbols icon--symbols--options"></span>Options</a></li>
                    <!-- FEATURE:IS_TX -->
                    ${elrsState.config['button-actions'] && elrsState.config['button-actions'].length !== 0 ? html`
                                <li><a id="menu-buttons" href="#buttons"><span class="mui--align-middle icon--symbols icon--symbols-buttons"></span>Buttons</a></li>
                            ` : ''}
                    <li><a id="menu-models" href="#models"><span class="mui--align-middle icon--symbols icon--symbols--settings"></span>Import/Export</a></li>
                    <!-- /FEATURE:IS_TX -->
                    <!-- FEATURE:NOT IS_TX -->
                    ${elrsState.config.pwm !== undefined ? html`
                            <li><a id="menu-connections" href="#connections"><span class="mui--align-middle icon--symbols icon--symbols--connections"></span>Connections</a></li>
                            ` : ''}
                    <li><a id="menu-serial" href="#serial"><span class="mui--align-middle icon--symbols icon--symbols--serial"></span>Serial</a></li>
                    <!-- /FEATURE:NOT IS_TX -->
                    <li><a id="menu-wifi" href="#wifi"><span class="mui--align-middle icon--symbols icon--symbols--wifi"></span>WiFi</a></li>
                    <li><a id="menu-update" href="#update"><span class="mui--align-middle icon--symbols icon--symbols--update"></span>Update</a></li>
                </ul>
            </li>
        `
    }
}