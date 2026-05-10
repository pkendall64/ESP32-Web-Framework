import {MenuGroup} from "../utils/menugroup.js";
import {html} from "lit";
import {elrsState} from "../utils/state.js";
import {customElement} from "lit/decorators.js";

@customElement('advanced-group')
class AdvancedGroup extends MenuGroup {
    constructor() {
        super('advanced', ['hardware', 'voltage', 'cw', 'lr1121'])
    }

    showPanel(route) {
        switch (route) {
            case 'hardware':
                return html`<hardware-layout></hardware-layout>`
            case 'cw':
                return html`<continuous-wave></continuous-wave>`
            // FEATURE:NOT IS_TX
            case 'voltage':
                return elrsState.settings?.voltage_source_count > 0 ? html`<voltage-calibration-panel></voltage-calibration-panel>` : null
            // /FEATURE:NOT IS_TX
            // FEATURE:HAS_LR1121
            case 'lr1121':
                return html`<lr1121-updater></lr1121-updater>`
            // /FEATURE:HAS_LR1121
            default:
                return null
        }
    }

    render() {
        return html`
            <li >
                <strong>Advanced</strong>
                <ul>
                    <li><a id="menu-hardware" href="#hardware"><span class="mui--align-middle icon--symbols icon--symbols--hardware"></span>Hardware Layout</a></li>
                    <!-- FEATURE:NOT IS_TX -->
                    ${elrsState.settings?.voltage_source_count > 0 ? html`
                                <li><a id="menu-voltage" href="#voltage"><span class="mui--align-middle icon--symbols icon--symbols--voltage"></span>Voltage Calibration</a></li>
                            ` : ''}
                    <!-- /FEATURE:NOT IS_TX -->
                    <li><a id="menu-cw" href="#cw"><span class="mui--align-middle icon--symbols icon--symbols--wave"></span>Continuous Wave</a></li>
                    <!-- FEATURE:HAS_LR1121 -->
                    <li><a id="menu-lr1121" href="#lr1121"><span class="mui--align-middle icon--symbols icon--symbols--lr1121"></span>LR1121 Firmware</a></li>
                    <!-- /FEATURE:HAS_LR1121 -->
                </ul>
            </li>
        `
    }
}