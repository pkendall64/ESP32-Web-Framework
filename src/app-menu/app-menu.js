import "../app-panels/info-panel.js"
import {html} from "lit";
import {elrsState} from "../app-state/state.js";

export const APP_MENU = {
    General: {
        info: {
            label: 'Information',
            panel: html`<info-panel></info-panel>`
        },
        bind: {
            label: 'Binding',
            group: 'general',
            panel: html`<binding-panel></binding-panel>`,
        },
        options: {
            label: 'Options',
            group: 'general',
            // FEATURE:IS_TX
            panel: html`<tx-options-panel></tx-options-panel>`
            // /FEATURE:IS_TX
            // FEATURE:NOT IS_TX
            panel: html`<rx-options-panel></rx-options-panel>`
            // /FEATURE:NOT IS_TX
        },
        // FEATURE:IS_TX
        buttons: {
            label: 'Buttons',
            group: 'general',
            enabled: () => { return elrsState.config['button-actions'] && elrsState.config['button-actions'].length !== 0 },
            panel: html`<buttons-panel></buttons-panel>`,
        },
        models: {
            label: 'Import/Export',
            group: 'general',
            panel: html`<models-panel></models-panel>`,
        },
        // /FEATURE:IS_TX
        // FEATURE:NOT IS_TX
        connections: {
            label: 'Connections',
            group: 'general',
            enabled: () => { return elrsState.config.pwm !== undefined },
            panel: html`<connections-panel></connections-panel>`,
        },
        serial: {
            label: 'Serial',
            group: 'general',
            panel: html`<serial-panel></serial-panel>`,
        },
        // /FEATURE:NOT IS_TX
        wifi: {
            label: 'WiFi',
            group: 'general',
            panel: html`<wifi-panel></wifi-panel>`,
        },
        update: {
            label: 'Update',
            group: 'general',
            panel: html`<update-panel></update-panel>`,
        }
    },
    Advanced: {
        hardware: {
            label: 'Hardware Layout',
            group: 'advanced',
            panel: html`<hardware-layout></hardware-layout>`,
        },
        <!-- FEATURE:NOT IS_TX -->
        voltage: {
            label: 'Voltage Calibration',
            group: 'advanced',
            enabled: () => { return elrsState.settings?.voltage_source_count > 0 },
            panel: html`<voltage-calibration-panel></voltage-calibration-panel>`,
        },
        <!-- /FEATURE:NOT IS_TX -->
        wave: {
            label: 'Continuous Wave',
            group: 'advanced',
            panel: html`<continuous-wave></continuous-wave>`,
        },
        <!-- FEATURE:HAS_LR1121 -->
        lr1121: {
            label: 'LR1121 Firmware',
            group: 'advanced',
            panel: html`<lr1121-updater></lr1121-updater>`,
        }
        <!-- /FEATURE:HAS_LR1121 -->
    }
}
