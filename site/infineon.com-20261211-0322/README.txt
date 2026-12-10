Local copy of https://www.infineon.com/
Captured 2026-12-10T22:22:08.012Z by Site Mirror

RUN IT
  Windows        double-click open-site.cmd
  macOS / Linux  sh open-site.sh
  Either needs Python, which most machines already have. Any static host
  works too - drop this folder on Netlify, Vercel or GitHub Pages.

  Double-clicking index.html works for plain static sites. Sites built with
  React, Vue, Svelte or Vite need the server above, because browsers block
  ES modules and fetch() over file:// for security. That is a browser rule,
  not a limit of this export.

ONE PROMPT, IF YOU WANT IT REBUILT OR REPAIRED BY AI
  Open AI-PROMPT.txt beside this file, copy the whole thing, and paste it
  into Claude, Cursor, Copilot or ChatGPT with this folder open. It knows
  the shape of this archive and what to do about anything that is broken.

WHAT IS IN HERE
  index.html      the page exactly as it was rendered. The site's framework
                  scripts are removed, because running them against a
                  snapshot makes React and friends throw the page away and
                  re-render it from data they cannot reach offline. CSS
                  animations and transitions still run.
  live/index.html the document the server sent, with the real scripts. Open
                  this one if you want carousels, menus and JavaScript
                  animation to actually run. Anything that waits on a live
                  API will wait forever.
  styles.css      every stylesheet the page used, flattened into one file,
                  including @font-face, @keyframes and media queries
  _ext/<host>/    files that came from another domain (CDN images, fonts, video)
  _mirror/        the fallback shim and the capture report
  everything else the site's own folders, at their original paths

UNPACK SOMEWHERE SHORT
  Windows refuses paths over 260 characters and fails silently, one file at
  a time. A Downloads folder is fine; a deeply nested one may quietly lose
  files and look like a bad export.

REUSING A SECTION
  Copy the markup you want out of index.html, keep styles.css alongside it,
  and copy the asset folders it references. Class names are the site's own,
  so the CSS keeps matching.

CAPTURED
  1243 files, 1680.2 MB
  26664 references pointed at local files
  293 assets could not be downloaded; those still load from
  the original server, so the page looks right online and shows gaps offline.

Only copy sites you own or have permission to copy. The content stays
subject to its owner's copyright.
