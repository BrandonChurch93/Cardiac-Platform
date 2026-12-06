# preview-host

A second build of the product for the private preview address. The ordinary build (`npm run build`) does not
load anything here and is unchanged.

    node preview-host/build.mjs OUTPUT-FOLDER          (from the checkout top; OUTPUT-FOLDER outside the checkout)
    node preview-host/check-served.mjs OUTPUT-FOLDER   (no browser; about a second)
    node preview-host/prove.mjs OUTPUT-FOLDER REPORT-FOLDER [--first]

- `build.mjs` runs the ordinary build's four steps into OUTPUT-FOLDER, with `rewrites.mjs` applied to the
  source as it is read (no file under `src` changes on disk), then puts `shim.js` first in every page and
  makes every address from "/" in the pages relative, with `index.html` named. Last, it writes every folder
  of a name the address does not serve under the name in `served.mjs`, and the links in the pages follow it.
  The build fails if a folder of a refused name is left in the output, or if the served name is already taken.
- `rewrites.mjs` names each product line the preview build reads differently. Each must be found exactly
  once, or the build fails.
- `served.mjs` is the one table of folder names the address does not serve, each with the name it is served
  under: today `build`, served as `b-u-i-l-d`. Measured on the address on December 6, 2026 for three pages
  (`app/case/c-0417|c-0418|c-0420/twin/build/`: 404, application/json). That every folder named `build` is
  refused is a model drawn from those three, not a measure; the compare on the live address after each upload
  is what proves it each time. No other name is known to be refused.
- `shim.js` knows where the product's own addresses ("/app/cases/") are at the preview address, and starts
  workers in the one way a sandboxed page may. It uses neither `window.top` nor `window.parent`. Its `real()`
  and `pathOf()` are where the two names of a moved folder meet: the product goes on speaking
  "/.../twin/build/" while the file is asked for under `b-u-i-l-d`. No product line and no product route
  changes for it.
- `serve-copy.mjs` serves a folder as the preview address serves it: nine folders down, the sandbox header and
  `access-control-allow-origin: *` on every response, 404 for a folder address, one inline script appended to
  each page, and always 404 (application/json) for any path holding a folder of a refused name.
- `check-served.mjs` asks that copy for every file of OUTPUT-FOLDER by its address and says how many it
  serves and which it does not. Exit 1 if any file is not served. It is run on every output before its archive
  is sent, and its line goes with the archive.
- `prove.mjs` drives one browser over that copy and writes what it measured to REPORT-FOLDER/proof.json. It
  opens every address by the address it is served under, and reloads on each screen whose folder was moved.
  A worker that has neither answered, failed nor been ended is counted "neither" only if it is at least as
  old as the wait given to it; a younger one is "tooYoungToSay". It decides nothing.
