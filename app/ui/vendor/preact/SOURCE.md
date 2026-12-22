# Vendored Preact

- Package: `preact`
- Version: `11.3.0`
- Source: https://registry.npmjs.org/preact/-/preact-11.3.0.tgz
- Tarball SHA-256: `71d9220b2cab59f8c3a67dda7eca0329206a16b417cd50a1a06974a32bd09a71`
- License: MIT (see `LICENSE`)

Vendored to keep the UI's runtime supply chain auditable: no install-time fetch,
no transitive deps, fixed bytes on disk. Aliased into the build via
`app/ui/vite.config.js` (replaces `react`, `react-dom`, `react-dom/client`,
`react/jsx-runtime`).

Used (bundled) files only:
- `dist/preact.mjs`
- `hooks/dist/hooks.mjs`
- `compat/dist/compat.mjs`
- `jsx-runtime/dist/jsxRuntime.mjs`

Other directories from the upstream tarball are kept as-is for traceability but
are not referenced by any alias and therefore never reach the production bundle.

To refresh: download the new tarball, verify its SHA, replace the contents of
this directory, and update this file.

(Migration prepared with help from Claude Code.)
