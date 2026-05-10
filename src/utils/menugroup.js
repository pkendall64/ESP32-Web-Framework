import {hideLoadingOverlay, showLoadingOverlay} from "./feedback.js";
import {LitElement} from "lit";

export class MenuGroup extends LitElement {
    loaded = false

    constructor(groupFile, links) {
        super()
        this.groupFile = groupFile
        this.links = links
    }

    createRenderRoot() {
        return this
    }

    load(route) {
        if (!this.loaded && this.links.includes(route)) {
            return showLoadingOverlay('Loading...')
                .then(() => import((`../page-groups/${this.groupFile}-imports.js`)))
                .finally(() => {
                    hideLoadingOverlay()
                    this.loaded = true
                })
        }
        return Promise.resolve()
    }
}