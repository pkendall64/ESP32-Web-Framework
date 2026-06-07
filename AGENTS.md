# AGENTS

Project context for future chats/agents working in this repository.

## Project Summary
- Name: `elrs-ui`
- Stack: Vite + Lit 3 + decorators
- Package manager / command runner: **npm**
- Goal profile: ESP32-served web UI, keep payload small and request count low.

## Current Architecture Decisions

### Build/output shape (intentional)
- Keep chunking strategy as:
  - `index.html`
  - `utils-*.js`
  - lazy route chunks (`general-imports-*.js`, `advanced-imports-*.js`)
- Do **not** collapse everything into a single JS bundle.

### CSS strategy
- Global app CSS is inlined into `dist/index.html` for deploy.
- Shared CSS marker is: `data-ewf-shared-app-css`.
- `src/components/ewf-element.js` reads that marker and injects shared CSS into shadow roots.
- `index.html` source stylesheet link includes the same marker for dev parity.

### Alert/modal strategy
- Alerts are Lit-based (no legacy string-templated DOM injection).
- `showAlert` / `showConfirm` in `src/utils/feedback.js` call `openAlertDialog(...)`.
- `cuteAlert` has been removed.
- Base modal component exists:
  - `src/components/ewf-modal.js`
- Alert dialog extends it:
  - `src/components/alert-dialog.js`
- Voltage calibration wizard also uses modal base patterns.

### Icon strategy
- Icons are JS/Lit-driven (not legacy `icons.css` mask classes).
- Shared icon component:
  - `src/components/icon.js` (`<ewf-icon name="...">`)
- Alert icons are in JS map:
  - `src/components/alert-icons.js`
- `src/assets/icons.css` and global references were removed from active usage.

### Semantic utility classes
- Background utility classes live in `src/assets/main.css`:
  - `.error-bg`, `.success-bg`, `.warning-bg`, `.question-bg`, `.info-bg`

## Scripts of Interest

### Standard
- `npm run dev`
- `npm run build`
- `npm run preview`

### Prod-like local validation
- `npm run dev:prodlike`
- `npm run dev:prodlike:tx`
- `npm run dev:prodlike:rx`
- `npm run dev:prodlike:rx-esp32`

These run build+watch + preview to expose dev/build parity issues early.

## Important Constraints / Preferences
- Prefer Lit-idiomatic components and composition.
- Avoid `createRenderRoot() { return this }` for new components unless absolutely necessary.
- Keep deployed assets tight for ESP32 constraints.
- Minimize number of runtime HTTP requests.
- Preserve behavior unless explicitly asked to change UX.

## Notes for Future Refactors
- If adjusting modal behavior, ensure components that *extend* modal base do not accidentally become permanently modal-like.
- Keep dev and build CSS behavior aligned via the shared marker path.
- Watch for tree-shake regressions when class names are generated dynamically.
- When moving styles from global CSS to component CSS, re-check both payload and chunk balance.
