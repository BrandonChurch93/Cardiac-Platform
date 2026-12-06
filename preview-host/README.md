# preview-host

A second build of the product for the private preview address. The ordinary build (`npm run build`) does not
load anything here and is unchanged.

    node preview-host/build.mjs OUTPUT-FOLDER          (from the checkout top; OUTPUT-FOLDER outside the checkout)
    node preview-host/prove.mjs OUTPUT-FOLDER REPORT-FOLDER [--first]

- `build.mjs` runs the ordinary build's four steps into OUTPUT-FOLDER, with `rewrites.mjs` applied to the
  source as it is read (no file under `src` changes on disk), then puts `shim.js` first in every page and
  makes every address from "/" in the pages relative, with `index.html` named.
- `rewrites.mjs` names each product line the preview build reads differently. Each must be found exactly
  once, or the build fails.
- `shim.js` knows where the product's own addresses ("/app/cases/") are at the preview address, and starts
  workers in the one way a sandboxed page may. It uses neither `window.top` nor `window.parent`.
- `serve-copy.mjs` serves a folder as the preview address serves it: nine folders down, the sandbox header and
  `access-control-allow-origin: *` on every response, 404 for a folder address, one inline script appended to
  each page.
- `prove.mjs` drives one browser over that copy and writes what it measured to REPORT-FOLDER/proof.json. It
  decides nothing.
