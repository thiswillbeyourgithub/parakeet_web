# Vendored noble-post-quantum (ML-KEM-1024 only)

- Package: `@noble/post-quantum`
- Version: `0.7.1`
- Source: https://registry.npmjs.org/@noble/post-quantum/-/post-quantum-0.7.1.tgz
- Tarball SHA-256: `e98947485ff33c322ce75f8ae32cf7041a510dca9b8135f10475c8c10c956bab`
- License: MIT (see `LICENSE`, copied from the tarball)
- Bundled dependency: `@noble/hashes` 2.4.0 (MIT, same author), pulled in by npm when installing the package above

ML-KEM-1024 (FIPS 203) for the post-quantum half of the remote-mic hybrid key exchange (ECDH P-384 + ML-KEM-1024, protocol 6). No browser ships ML-KEM in Web Crypto yet, so it comes from this pure-JS library. Imported by `app/ui/src/lib/remote-crypto.js` with a relative path (not a Vite alias) so the Node unit tests load the exact same file the browser bundle does; Vite bundles it into the main and phone chunks, so CSP and SRI need nothing new.

`ml-kem1024.mjs` is NOT a file from the tarball: it is a single-file ESM bundle that keeps only `ml_kem1024`, built like this (same code body as the IIFE WebSend vendors, only the wrapper differs):

```sh
# in a scratch dir
npm i @noble/post-quantum@<ver> esbuild
cat > entry.js <<'EOF'
import { ml_kem1024 as kem } from '@noble/post-quantum/ml-kem.js';
export const ml_kem1024 = Object.freeze({
  keygen: kem.keygen,
  encapsulate: kem.encapsulate,
  decapsulate: kem.decapsulate,
  lengths: Object.freeze({ ...kem.lengths }),
});
EOF
npx esbuild entry.js --bundle --format=esm --target=es2020 --legal-comments=inline --outfile=out.mjs
```

then prepend the one-line `/*! @noble/post-quantum vX.Y.Z ... */` banner (`test/unit/vendor-manifest.test.mjs` reads the version from it and checks it against this file and `app/ui/vendor/package.json`).

`scripts/update-vendored.sh` does not handle this package (the file is a build output, not a tarball file): on a Dependabot bump of the pin in `app/ui/vendor/package.json`, rebuild by hand as above, update this file, and run the remote-crypto unit tests.

Caveat recorded in the threat model: this JS is not constant-time. Every ML-KEM key in the remote mic is single-use (fresh per handshake), which leaves a timing side channel almost nothing to accumulate.

(Vendored with the help of Claude Code.)
