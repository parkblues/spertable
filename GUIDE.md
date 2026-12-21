# SPERTABLE Editing & Reprogramming Guide

Use this guide to find the exact file and symbol to edit for text, styling, icons, or app behavior.

## Where to Edit Text and Headlines

| What you want to change | File | Exact place |
| --- | --- | --- |
| Browser tab title | `index.html` | `<title>` tag |
| Search/preview description | `index.html` | `<meta name="description" ...>` |
| Titlebar app name (`SPERTABLE`) | `index.html` and `src/js/config.js` | `<h1 id="brand-wordmark">` and `S.CONFIG.APP_NAME` |
| Web app installed name | `manifest.webmanifest` | `"name"`, `"short_name"`, `"description"` |
| Empty-state headline, body, and `_Trash` note | `index.html` and `src/js/config.js` | `#empty-title`, `#empty-body`, `#empty-note`, and `S.CONFIG.COPY` |
| "Try Sample Photos" button & badge text | `index.html` and `src/js/config.js` | `#try-sample-btn`, `#demo-mode-tag`, and `S.CONFIG.COPY` |
| Browser compatibility warning | `index.html` and `src/js/config.js` | `#browser-support-warning` and `S.CONFIG.COPY.browserWarning` |
| Status bar helper text | `index.html` and `src/js/config.js` | `#status-engine` and `S.CONFIG.COPY.statusEngineText` |
| Dialog hints ("Pick Any Folder" messages) | `src/js/config.js` | `pickAnyHintFs`, `pickAnyHintSample`, `pickAnyHintUnsupported` |
| Titlebar and menu bar controls, sort labels, sidebar text | `index.html` | `.titlebar`, `.menubar`, `<aside id="destinations-dock">` |
| Dialog titles and shortcut panel text | `index.html` | `#add-folder-dialog`, `#about-dialog`, `#shortcut-pop` |
| Version, credits, contact email | `index.html` | `#about-dialog` (`.about-block`, `mailto:` link) |
| Tag labels and technical tag names | `src/js/tags.js` | `COLORS` and `TECH` |
| Restore prompt text | `index.html` | `#restore-banner`, `#restore-workspace-btn` |
| Sort and filter labels | `index.html` | `#sort-pop`, `#filter-colors`, `#filter-tech`, `#clear-filters-btn` |
| Toast and error messages | `src/js/actions.js` and `src/js/fs.js` | `showToast(...)` and `throw new Error(...)` |

Tip: When changing a headline or shared string that appears in `S.CONFIG.COPY`, update both `src/js/config.js` (used dynamically) and the matching fallback element in `index.html` (shown before scripts run).

## Where to Change Look, Colors, and Icons

| What you want to change | File | Exact place |
| --- | --- | --- |
| Dark and light theme colors | `src/css/tokens.css` | `:root` (light) and `[data-theme="dark"]` |
| Interactive control border contrast | `src/css/tokens.css` | `--border-control` and `--border-strong` |
| Fonts, radii, dock and filmstrip sizes | `src/css/tokens.css` | `:root` block |
| Font stack (system UI, no webfont) | `src/css/tokens.css` | `--font-ui`, `--font-display`, `--font-mono` |
| Button styles, focus ring, inputs, keycaps | `src/css/base.css` | `.btn*`, `:focus-visible`, `.keycap`, `.text-input` |
| Layout, floating bar, dialogs | `src/css/layout.css` | `.stage-bar`, `.dock`, `.toast`, `.dialog` |
| Desktop shell, menubar, window, titlebar, traffic lights, shortcut panel | `src/css/shell.css` | `.menubar`, `.desk`, `.window`, `.titlebar`, `.traffic-light`, `.shortcut-pop` |
| Window stacking and narrow layout | `src/css/shell.css` and `src/css/responsive.css` | `@media (max-width: 899px)`, `@media (max-width: 759px)`, `@media (max-width: 640px)` |
| Reduced-motion, transparency, high contrast | `src/css/responsive.css` | Bottom `@media` blocks |
| Color tag palette | `src/css/layout.css` | `.tag-cyan`, `.tag-magenta`, `.tag-yellow`, `.tag-purple` |
| Sort and filter popover | `src/css/layout.css` and `src/css/shell.css` | `.sort-pop`, `.seg`, `.filter-row`, `.filter-chip` |
| Browser tab favicon and menubar mark | `assets/favicon.svg` | 32x32 SVG (referenced in `index.html`) |
| Large vector app icon | `assets/icon.svg` | 512x512 SVG (referenced in `manifest.webmanifest` and `README.md`) |
| PNG web app icons | `assets/icon-192.png`, `assets/icon-512.png` | Referenced in `index.html` and `manifest.webmanifest` |

If you change colors, check contrast against the rules in `DESIGN.md` (`>= 4.5:1` for normal text, `>= 3:1` for interactive control edges).

## Where to Reprogram Behavior

| Feature or behavior | File | Key functions |
| --- | --- | --- |
| Supported image extensions | `src/js/config.js` | `S.CONFIG.SUPPORTED_EXTS` |
| `_Trash` folder name | `src/js/config.js` | `S.CONFIG.TRASH_DIR_NAME` |
| Theme storage key | `src/js/config.js` | `S.CONFIG.THEME_STORAGE_KEY` |
| Filmstrip thumbnail max size | `src/js/config.js` | `S.CONFIG.THUMB_MAX_SIZE` |
| File reading, counting, subfolder listing | `src/js/fs.js` | `listPhotosFromDir`, `countPhotosInDir`, `listSubfolders` |
| Moving files and duplicate-name handling | `src/js/fs.js` | `safeMoveEntry`, `resolveUniqueFileName` |
| Folder name validation | `src/js/fs.js` | `validateFolderName` |
| Moving, trashing, restoring, undo | `src/js/actions.js` | `moveActivePhotoTo`, `trashActivePhoto`, `restoreActiveTrashPhoto`, `undoLastAction` |
| Sorting logic | `src/js/state.js` and `src/js/actions.js` | `S.Utils.sortPhotos`, `S.Actions.changeSort` |
| Tag filtering and the filtered list | `src/js/tags.js` and `src/js/actions.js` | `S.Tags.matches`, `toggleFilterColor`, `toggleFilterTech`, `clearFilters`, `S.Actions.refreshFilteredPhotos`, `S.state.allPhotos` |
| Pinning / creating destination folders | `src/js/actions.js` and `src/js/app.js` | `addDestinationHandle`, `openAddFolderDialog`, `#mkdir-form` submit handler |
| EXIF camera data & date metadata | `src/js/exif.js` | `parseTiffExif`, `buildMetaSummary`, `readPhotoMetadata` |
| Lazy filmstrip thumbnails | `src/js/render.js` | `ensureThumbnail`, `setupThumbObserver`, `renderFilmstrip` |
| Active photo indicator, metadata, dock | `src/js/render.js` | `renderStage`, `renderPhotoExif`, `renderGrabHandState`, `renderDestinations` |
| Drag-to-folder, flick swipe, zoom, Tap Nav | `src/js/gestures.js`, `src/js/actions.js` | `initGestures`, `updateZoom`, `setGrabHand`, `toggleGrabHand` |
| Spring math, momentum, rubber-banding | `src/js/physics.js` | `Spring2D`, `VelocityTracker`, `project`, `rubberband` |
| Photo keyboard shortcuts & button wiring | `src/js/app.js` | `bindEvents` and `document.addEventListener('keydown', ...)` |
| Shortcut panel open and close, `?` key | `src/js/shell.js` | `openShortcut`, `closeShortcut`, `#shortcut-btn`, `#shortcut-pop` |
| Window close, minimize, fullscreen, menus, clock | `src/js/shell.js` | `setClosed`, `setMinimized`, `setFullscreen`, `setupMenu`, `tick` |
| About dialog open and close | `src/js/shell.js` | `data-menu-action="about"`, `#about-dialog`, `#about-close`, `#about-done` |
| Color and technical tags, badges | `src/js/tags.js` | `setColor`, `toggleTech`, `clearTags`, `sync`, `decorateThumb`, `describe` |
| Tag keyboard shortcuts | `src/js/tags.js` and `src/js/app.js` | `handleShortcut`, `COLOR_KEYS`, `TECH_KEYS` |
| Tag storage key and per-photo key | `src/js/tags.js` | `STORAGE_KEY`, `keyFor` |
| Saved folder handles | `src/js/persist.js` | `loadWorkspace`, `saveWorkspace`, `clearWorkspace` |
| Restore and Reset folders | `src/js/actions.js` and `src/js/shell.js` | `initWorkspaceRestore`, `restoreSavedWorkspace`, `resetSavedWorkspace`, `#reset-folders-btn` |
| Offline sample photos | `src/js/sample.js` | `buildSampleScene`, `loadSampleWorkspace`, `revokeSampleWorkspace` |
| Sidebar focus / `inert` handling | `src/js/state.js` | `syncDockInert`, `setDockOpen` |

## Why Scripts Use `window.Spertable` Instead of ES Modules

SPERTABLE is designed to run when you double-click `index.html` directly from disk (`file://`). Browsers block `<script type="module">` imports over `file://` due to CORS rules. Loading classic `<script defer>` files attached to `window.Spertable` keeps the project modular while staying runnable without a local server.

Keep this `<script defer>` load order at the bottom of `index.html`:

1. `config.js`
2. `physics.js`
3. `state.js`
4. `fs.js`
5. `persist.js`
6. `tags.js`
7. `sample.js`
8. `exif.js`
9. `render.js`
10. `gestures.js`
11. `actions.js`
12. `app.js`
13. `shell.js`

## Testing Changes

- **Direct disk test**: open `index.html` directly in Chrome or Edge to test real File System Access permissions and folder moves.
- **No-file quick test**: open `index.html`, click **Try Sample Photos**, and test navigation, sorting, zoom, folder creation, moves, `_Trash`, restore, and undo.
- **Window test**: close, reopen, minimize, restore, and toggle fullscreen from the traffic lights, and check that the menu bar stays visible in fullscreen.
- **Tag test**: load sample photos, assign a color and two technical tags, switch photos and come back, then press Clear. Check the stage pill and the 72px thumbnail badges.
- **Filter test**: open Sort, pick a sort order, then select a color and a technical filter. Check the trigger count, the reduced filmstrip, the zero-match message, and Clear filters.
- **Restore test**: open a real folder in Chrome or Edge, add a destination, reload, and allow the Reconnect prompt. Press Reset to forget the saved folders.
- **Check console**: open DevTools (`F12`) and verify zero errors after edits.

## License

SPERTABLE is released under the Apache License 2.0. See `LICENSE`.
