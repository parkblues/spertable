# Changelog

All notable changes to SPERTABLE are documented in this file.

## [2.2.0] - 2026-12-22

**SPERTABLE V.2.2 (Stable)**

### Fixed
- Folder opening reads file handles in parallel, and destination/`_Trash` counts refresh in the background after the photos render.
- EXIF reads start at 64 KB and grow only when a JPEG header could still hide APP1, with one cached read per photo, next-photo prefetch, and async stage decoding.
- PNG and WebP EXIF is found after large image chunks by seeking chunk headers, so megabytes of pixels no longer hide it.
- Camera data is no longer lost when a large ICC or XMP block pushes EXIF past the old 256 KB read limit, or when an EXIF segment crosses the read window.
- Impossible EXIF dates such as `2024:02:31` are rejected instead of rolling into March.
- Filmstrip thumbnails now share one decode promise per photo, decode at most two at a time on their own canvas, and ask for a downscaled decode where the browser supports it.
- A cancelled pointer no longer commits a drop, trash, move, or photo change.
- Arrow keys inside menus and popovers no longer change the photo.
- Tap Nav keeps the current pan when switching photos, as the zoom comparison flow promises.
- A failed copy fallback removes the partial destination file.
- The Add Folder dialog opens immediately and fills its subfolder list asynchronously.
- Pinning a folder renders right away, and its photo count fills in when ready.
- Moving, trashing, or restoring a photo updates only that filmstrip item.
- Removed the Folders toggle, dock close button, and dock backdrop, which had no visible effect.

## [2.1.0] - 2026-12-21

**SPERTABLE V.2.1 (Stable)**

### Added
- GitHub Pages deployment workflow, `.nojekyll`, and `.gitignore` entries for OS, editor and runtime files.
- Keyboard shortcuts for tags: `Q` `W` `E` `R` for Cyan, Magenta, Yellow and Purple, `\` `]` `[` for Blurry, Over Exposure and Under Exposure, `P` for Noisy, `I` for Invalid Photo.

### Changed
- Color tags are now Cyan, Magenta, Yellow and Purple, each with light and dark values.
- Filmstrip thumbnails grow to 72px. Technical tag glyphs are 12px white on a solid scrim and wrap, so every tag stays visible.
- The Sort select becomes a menu-bar style popover: a segmented native sort control plus color and technical filter chips.
- Filters combine within a group with OR and across groups with AND. The trigger shows the active filter count, and a zero-match view offers Clear Filters.
- Below 760px the sort popover becomes a bottom sheet inset 8px.
- The titlebar appearance control is icon only, and the closed-window tile is a larger desktop-style icon.

### Removed
- The native select styling, now unused.
- The bundled Plus Jakarta Sans files, unused since the system font stack.

### Fixed
- The loading card no longer stays visible behind the empty state.
- Long folder names wrap inside state-card buttons and ellipsize in the sidebar trash button.
- Stage bar controls share one 30px height.

## [2.0.0] - 2026-12-21

**SPERTABLE V.2 (Stable)**

### Added
- Tags panel in the sidebar with four color tags (Yellow, Red, Green, Blue) and five technical tags (Blurry, Over Exposure, Under Exposure, Noisy, Invalid Photo), each with an in-house SVG glyph.
- Tag badges on the stage and on filmstrip thumbnails. Color tags show a corner marker, technical tags show a compact glyph row.
- Tag persistence in `localStorage`, keyed per photo, so tags return when a folder is reopened.
- Workspace restore: the source folder and pinned destinations are saved in IndexedDB and reopened in the next session. A Reconnect banner appears when the browser needs one click to re-grant folder permission.
- Reset button in the menu bar: forgets saved folders and returns to the start screen.

### Changed
- Sidebar now holds Tags above Destinations.
- Version strings updated to V2.0.

## [1.0.0] - 2026-12-20

**SPERTABLE V.1.0 (Stable)**

### Added
- Desktop window shell: 28px menu bar with File and View menus, a floating window capped at 1180px, a 52px titlebar, functional traffic lights, a 292px destinations sidebar, and a status bar.
- Window controls: close (with an Open SPERTABLE card to reopen), minimize to a titlebar strip, and fullscreen that keeps the menu bar visible.
- About dialog in the File menu: personal use notice, developer credits, SPERPACK SOFTWARE attribution, and the contact email.
- Shortcut dropdown in the menu bar: keyboard list, icon legend, and the same panel on `?`. It replaces the shortcuts dialog.
- Tidy pass: icon-only appearance control in the titlebar, a desktop-style reopen tile, and the version in the status bar.
- Apache License 2.0 in `LICENSE`.
- Responsive shell: the sidebar stacks under the content below 900px, and the desktop chrome folds away below 760px.

### Kept
- Local folder browsing with the File System Access API, destination folder pinning, keyboard triage with keys `1` to `9`, drag and drop, `_Trash` recovery and restore, undo, sorting, zoom and gestures, EXIF metadata, offline sample photos, lazy filmstrip thumbnails, and light and dark themes.

## [0.3.0] - 2026-12-19

### Added
- **Grab Hand / Tap Nav mode (`G`)**: added `#grab-hand-btn` toggle in the stage bar and `G` keyboard shortcut. Grab Hand mode drags/pans photos as usual. Tap Nav mode disables grabbing and double-click zoom so tapping the left or right half of the stage switches to the previous or next photo while keeping the current zoom level.
- **Offline Plus Jakarta Sans font**: bundled variable WOFF2 font files (`latin` and `latin-ext`) under `assets/fonts/` and declared `@font-face` rules in `src/css/tokens.css` so typography works offline without CDN calls.
- **Slide EXIF metadata reader (`src/js/exif.js`)**: parses JPEG APP1, PNG `eXIf`, and WebP `EXIF` headers with zero dependencies to display capture date (falling back to file modified date) and camera settings (camera model, focal length, aperture, shutter speed, ISO) on each slide, or `"No camera data"` when absent.

### Fixed
- Set explicit height on `.select-input` (`36px` desktop, `44px` tablet/mobile) to eliminate extra vertical padding inside the Sort dropdown.

## [0.2.0] - 2026-12-19

### Changed
- Renamed the application from Lighttable to **SPERTABLE**.
- Split the single-file `index.html` into a repo-ready structure with `src/css/` (`tokens.css`, `base.css`, `layout.css`, `responsive.css`) and `src/js/` (`config.js`, `physics.js`, `state.js`, `fs.js`, `sample.js`, `render.js`, `gestures.js`, `actions.js`, `app.js`).
- Replaced `<script>` inline logic with classic `<script defer>` files attached to `window.Spertable` so opening `index.html` directly from disk (`file://`) continues to work without a server.
- Updated copy to remove duplicate `_Trash` explanations, replace developer phrasing ("In-Memory Sample") with "Try Sample Photos", and remove inaccurate browser claims about Brave.
- Preserved the currently selected photo when switching sort order.
- Zooming via double-click or `Ctrl+wheel` now focuses on the pointer position.

### Added
- Simple lighttable-frame favicon and web app icons: `assets/favicon.svg`, `assets/icon.svg`, `assets/icon-192.png`, and `assets/icon-512.png`.
- Web app manifest (`manifest.webmanifest`) and theme-color metadata.
- `.gitignore`, `README.md`, `GUIDE.md`, and `DESIGN.md`.

### Fixed
- Disabled "Pick Any Folder on Computer" in sample mode and added a guard in `safeMoveEntry()` so sample files cannot be moved into real disk handles.
- Preserved file modified timestamps during real moves by preferring `FileSystemFileHandle.move()` before falling back to size-verified copy-then-delete.
- Clamped pan offsets whenever zooming out so the image cannot get stranded off-screen.
- Blocked key repeat on `Delete`, `Backspace`, `1` to `9`, `Ctrl+Z`, `Z`, `O`, and `?` shortcuts to prevent accidental chained moves or deletes.
- Revoked sample blob URLs when switching from sample mode to a local folder, and revoked cached thumbnail blob URLs when photos are removed.
- Wrapped subfolder dialog buttons inside `<div role="listitem">` elements instead of placing `role="listitem"` directly on `<button>`.
- Preserved keyboard focus inside the destinations list and filmstrip across updates instead of dropping focus to `document.body`.
- Marked the closed mobile destinations drawer as `inert` and `aria-hidden="true"`, moved focus inside on open, and restored focus to the trigger on close.
- Increased mobile zoom buttons (`<= 600px`) from `40px` to `44px` minimum tap targets.
- Darkened light-mode `--danger-text` from `#B42318` to `#991B1B` so error text passes WCAG AA (`5.45:1` on tinted backgrounds).
- Added `--border-control` tokens in both themes so interactive control borders meet WCAG 1.4.11 (`>= 3:1`).
- Respected `prefers-reduced-motion: reduce` when scrolling the active filmstrip thumbnail into view and navigating between photos.
- Added lazy, downscaled filmstrip thumbnails (`createImageBitmap` + `IntersectionObserver`) and in-place active-state updates to avoid rebuilding the entire filmstrip on every photo switch.
- Updated destination and `_Trash` counts incrementally after move, trash, and restore actions instead of re-scanning every folder on disk.
- Removed inline styles and the unused `.dir-status` class from the Add Folder dialog.

## [0.1.0] - Initial release
- Single-file standalone photo organizer (`Lighttable`) with File System Access API folder browsing, destination pinning, keyboard shortcuts, drag-and-drop triage, `_Trash` recovery subfolder, undo, light/dark themes, and offline sample photos.
