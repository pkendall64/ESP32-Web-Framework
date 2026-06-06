import { html } from 'lit'

import appCssUrl from '../assets/app.css?url'

export const sharedCssLinks = html`
  <link rel="stylesheet" href="${appCssUrl}" />
`
