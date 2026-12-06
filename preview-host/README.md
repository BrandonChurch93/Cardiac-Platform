# preview-host

A second build of the product for the private preview address. The ordinary build (`npm run build`) does not
load anything here and is unchanged.

    node preview-host/build.mjs OUTPUT-FOLDER          (from the checkout top; OUTPUT-FOLDER outside the checkout)
    node preview-host/check-served.mjs OUTPUT-FOLDER   (no browser; about a second)
    node preview-host/prove.mjs OUTPUT-FOLDER REPORT-FOLDER [--first] [--window WIDTHxHEIGHT]
    node preview-host/count-tissue.mjs OUTPUT-FOLDER REPORT-FOLDER [--frame N] [--key ADDRESS]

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
- `count-tissue.mjs` gives a tissue count that can be laid beside another night's: the site's first screen and
  one key screen (the Wave of c-0417 unless `--key` names another), each in a 1920x1080 and a 1440x900 window,
  with the beat held at one named study frame (`?studyFrame=N`, 19 unless `--frame` names another) and the
  level held (`?tier=balanced`). It takes the arrival as ended when the heart carries the product's own mark
  (`data-heart-ready="true"`), the fonts are in, and three photographs of the whole window 600 ms apart are the
  same byte for byte; each row says which of these it had. The figure is the pixels of the whole window that
  pass r>90, r-b>30, r-g>10, with their mean colour. The colour share `prove.mjs` prints for the heart is NOT
  such a count: it is one photograph of the heart's canvas at whatever instant the mark was reached.
- `prove.mjs --window WIDTHxHEIGHT` gives the one browser that window (1440x900 unless named). Every row
  opened by address carries the window the page itself read, and the first line printed counts the rows
  by that window. Nothing else in the pass changes with it.
- The heart of each row in `prove.mjs`. THE MARK is two things together, at the same reading:
  1. `data-surface-detail="full"` on `#priorbeat-heart`, the product's own word that the picture carries the
     surface's full detail (src/core/README.md);
  2. a drawn picture. EXACTLY WHAT THAT TESTS: at least one `priorbeat:drawn` event has been heard, at or after
     the row's navigation, by a capturing listener on the document that the pass puts there before any script
     of the page; the event's target is `#priorbeat-heart`, its `detail.version` is 1 and its
     `detail.pictureMs` is a finite number. The scene sends that event in the call that drew a picture,
     straight after the draw (src/core/scene-readout.ts). So it tests that the scene's own draw call ran and
     reported; it does NOT test what the picture shows, nor that the picture has an envelope (the count of
     events with one is printed beside it). An event that fails any of the three is counted apart and is not
     a drawn picture; the pass prints the total of those and every reading that had one, with which of the
     three it failed, so a risen version or a renamed host shows as events heard and not counted, not as
     silence. ONLY THE TIMES OF THE FIRST 20000 DRAWN PICTURES OF A DOCUMENT ARE KEPT: one heard after that
     is counted as not kept, and a reading at which that happened says so in capitals on its row and in a
     line of its own. A stay on the site long enough to spend the 20000 before the press would leave the
     entry with no kept picture, and the entry's line would say the limit was reached. "At or after the row's navigation": the document's start for a row opened by address;
     the press of the site's link for the entry, which keeps its document (its ms are that document's).
  The pass waits for both up to 30000 ms from the moment the row has settled. Each row says "heart read" or
  "no heart"; a "no heart" says "no heart host" (no such host in the page at the limit) or "limit reached"
  with the half or halves missing. The two halves are printed separately: how many rows read "full", how
  many heard a drawn picture, and for each row the ms from navigation to each (to "full": the first look,
  every 100 ms and at each drawn picture, at which the host read it).
  THE COLOUR SHARE IS A READING ONLY. When the mark is reached, or at the limit, one photograph is taken of
  the largest canvas with a box inside the host and the share of its pixels passing r>90, r-b>30, r-g>10 is
  printed, with the rows under 0.02 and the rows with no such canvas. It decides nothing: light that is not
  tissue passes that rule. Until the commit before this one the mark was that share reaching 0.02, and
  before that the largest canvas in view; no figure from one rule is laid beside a figure from another.
  THE ENTRY keeps the site's document, and the site alone could meet both halves: its host may read "full"
  before the press, and one picture drawn between the press and the cases screen is a drawn picture. So
  the entry's drawn pictures are counted twice and both counts are printed: from the press, and from the
  moment the cases screen has settled (its title and its h1). THE ENTRY'S MARK RESTS ON THE SECOND, with
  "full" read after it. Its "full first at" is the first look at or after the press at which the host read
  "full"; every ms is the kept document's. Only "words seen" is the document's from its start.
  The heart lines are readings: the tool sets no exit code from them (it never set one from any row).
- `prove.mjs --withhold-heart` is the proof that the mark can say no: every canvas of every page is refused
  a WebGL context (`getContext` answers null for a webgl kind), so the scene cannot draw. The run says at
  the head of its heart lines that the heart was withheld; it is a proof of the mark, not a pass.
- The layers of each row in `prove.mjs`. THE MARK READ IS THE ROWS' OWN TEXT: a row of the product's Layers panel
  (`section[aria-label="Layer switches"]`) whose `small` says "Loading". It is NOT `data-heart-ready` with the
  last words of `data-heart-waits`: on a moving page, which is every page of this pass, a layer on its way does
  not hold that mark (src/core/README.md). A watch is in every document from its first script and looks every
  100 ms; all its milliseconds are from the navigation of that document. After the row's heart has been read
  the row says in words "no layer rows" (no such panel in the page then; only the wave screens have one),
  "layers read" (a row was seen to say "Loading" and none has said it for 500 ms; with the ms at which the
  last one stopped, the ms at which the panel was first seen, and the rows that said it), "no row said
  Loading" (the panel is there and the watch never saw a row of it say "Loading": it has no loading time,
  is counted apart, and its ms, which is only when it was read, is kept out of least, middle and most) or
  "limit reached" (60000 ms from navigation).
  The mark is printed on every row that has the panel, with the host's `data-heart-ready`, the last
  `data-heart-waits` seen, `data-tissue-reason`, `data-tissue-layers` and the ms at which that last first named
  wave; the rows without the panel are printed as one list under the same mark. If the panel's label or the
  word "Loading" is renamed in the product, every row will say "no layer rows" or read at once.
- The site's chapter 4 in `prove.mjs`, the last step of the pass. The site has no Layers panel and so no Wave
  row. The marks read there are the chapter's own `data-current` (`section[data-section="S-4"]`) and wave named
  in the host's `data-tissue-layers`, up to 30 s after the chapter is put in view, in ms from navigation; the
  line says so, and "limit reached" if either did not come. "The host names wave" is THE HOST'S WORD that
  the wave is in the picture, as "full" is for the heart; no pixel of the picture is read for it.
  The workers are tallied after this step, so the workers of chapter 4's document are in the tally. Until
  the commit before this one they were not; a workers figure from before is not laid beside one from after.
- `prove.mjs --only ADDRESS[,ADDRESS]` opens by address only the application addresses named (the site, the
  entry, the study, the credits and chapter 4 are still done). The run says so in its first line, carries
  the addresses in `proof.json` as `only`, and gives the figure of addresses not reached by a link as not
  applying (null in the file), as `--first` does. It refuses in words, before anything is started, an
  address the application has not and an `--only` with no address after it (exit 2).
