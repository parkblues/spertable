# <img src="assets/icon.svg" alt="SPERTABLE icon" width="32" height="32" align="absmiddle"> SPERTABLE

**V2.1 (Stable)**

SPERTABLE is a local photo organizer that runs directly in your browser. Open a folder on your computer to preview images, move selects into pinned folders with keys `1` to `9` or drag and drop, and send rejects to a recoverable `_Trash` subfolder.

No install, no build step, and no server are required. Files stay on your device. The app remembers the last source folder and pinned destinations, so a new session can reopen them without picking again. Use **Reset** in the menu bar to forget them.

## Quick Start

1. Open `index.html` directly in Chrome or Edge.
2. Click **Open Local Folder** and pick a folder of photos.
3. Click **Add Folder** in the destinations sidebar to pin existing subfolders, create a new subfolder, or pick another folder on disk.
4. To test the interface without touching local files, click **Try Sample Photos** in any modern browser.

## Features

- Preview images (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif`, `.bmp`, `.svg`) in a neutral dark or light workspace.
- Move the active photo to pinned destination folders by clicking, pressing `1` to `9`, or dragging the image onto a folder row.
- Preserve file modified timestamps during moves using the browser's native `move()` API, with a size-verified copy fallback when needed.
- Send rejects to a `_Trash` subfolder inside the source folder, inspect `_Trash` anytime, and restore photos back to the source folder.
- Undo the most recent move, trash, or restore action with `Ctrl+Z` (or `Cmd+Z`) or the Undo button.
- Sort by Name, Newest, Oldest, or Largest while keeping your current photo selected. The Sort popover also filters the list by color and technical tags, with OR inside a group and AND across groups.
- Zoom with buttons, `Z`, `Ctrl+wheel`, or double-click around the pointer, and swipe or flick between photos with pointer gestures.
- Switch between **Grab Hand** mode (drag to pan while zoomed) and **Tap Nav** mode (grab disabled so tapping left or right moves between photos while keeping zoom) using `G` or the toolbar toggle.
- Display simple, readable date and EXIF camera metadata (camera, focal length, aperture, shutter speed, ISO when present) for each photo.
- Use the platform system font stack, so the interface renders offline with no external requests and no bundled webfont.
- Tag photos with four color tags (Cyan, Magenta, Yellow, Purple) and five technical tags (Blurry, Over Exposure, Under Exposure, Noisy, Invalid Photo). Badges appear on the stage and on 72px thumbnails, and tags persist per photo.
- Reopen the last source folder and pinned destinations automatically. A Reconnect banner asks for one click when the browser needs permission again.
- Forget the saved folders with **Reset** in the menu bar.
- Lazy-loaded, downscaled filmstrip thumbnails keep navigation responsive for larger folders.
- Desktop window shell with a menu bar, working traffic lights (close, minimize, fullscreen), a destinations sidebar, and a status bar. The shell folds to a stacked page on narrow screens.
- Shortcut panel in the menu bar: keyboard list, icon legend, and the same panel on `?`.
- Light and dark themes persisted in `localStorage`, defaulting to your system preference.

## Keyboard Shortcuts

| Action | Shortcut |
| --- | --- |
| Previous or next photo | `Left` / `Right` |
| Move photo to destination 1 to 9 | `1` to `9` |
| Move photo to `_Trash` | `Del` or `Backspace` |
| Undo last move or restore | `Ctrl+Z` (`Cmd+Z`) |
| Toggle zoom (Fit or 200%) | `Z` |
| Toggle Grab Hand or Tap Nav mode | `G` |
| Open local source folder | `O` |
| Tag Cyan, Magenta, Yellow, Purple | `Q` / `W` / `E` / `R` |
| Tag Blurry, Over Exposure, Under Exposure | `\` / `]` / `[` |
| Tag Noisy, Invalid Photo | `P` / `I` |
| Open or close the shortcut panel | `?` |
| Close dialog or menu | `Esc` |

Pressing the active color again clears it. A technical tag key toggles that tag.

## Browser Support

Direct local folder reading and writing requires the File System Access API, supported in **Chrome** and **Edge** when opened directly from disk or over HTTPS/localhost (not inside a restricted iframe). Sample photo mode works in modern browsers without file system permissions.

Saved folder restore stores directory handles in IndexedDB, which Chrome and Edge support. The browser still asks for permission again after a restart, and the Reconnect banner handles that with one click.

Note: browsers cannot move files to the operating system Recycle Bin or Trash directly. Deletes move files into a `_Trash` subfolder inside the opened source folder.

## Deploy on GitHub Pages

This is a static site: no build step, no server, no dependencies.

1. Push these files to a GitHub repository on the `main` branch.
2. Open the repository **Settings**, then **Pages**, and set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/pages.yml`) publishes the app on every push to `main`.
4. Open the Pages URL from the workflow run or the repository's Pages settings.

Alternative without Actions: set **Source** to **Deploy from a branch**, branch `main`, folder `/ (root)`.

All paths are relative, so the app also works from a project URL such as `https://name.github.io/repo/`. Direct folder access still needs Chrome or Edge in a secure context, and sample photos work anywhere.

## Project Layout

```text
.
├── index.html             Entry HTML shell
├── manifest.webmanifest   Web app manifest and icons
├── .nojekyll              Tells GitHub Pages to skip Jekyll
├── .gitignore             Ignored OS, editor and runtime files
├── .github/
│   └── workflows/
│       └── pages.yml      GitHub Pages deploy workflow
├── DESIGN.md              Palette, typography, contrast, and motion rules
├── GUIDE.md               Where to edit text, styles, icons, and code
├── CHANGELOG.md           Release history
├── LICENSE                Apache License 2.0
├── assets/
│   ├── favicon.svg        Tab favicon
│   ├── icon.svg           Vector app icon
│   ├── icon-192.png       Web app icon (192x192)
│   └── icon-512.png       Web app icon (512x512)
└── src/
    ├── css/
    │   ├── tokens.css     Theme colors, typography, radii, size variables
    │   ├── base.css       Reset, focus rings, buttons, inputs, keycaps
    │   ├── layout.css     Stage, filmstrip, dock, dialogs, toast
    │   ├── responsive.css Touch targets, narrow layout, reduced-motion, contrast
    │   └── shell.css      Desktop shell: menubar, desk, window, titlebar, sidebar
    └── js/
        ├── config.js      App name, constants, extensions, and editable copy
        ├── physics.js     Spring physics, velocity tracker, rubber-banding
        ├── state.js       Shared state, DOM cache, utility helpers, theme
        ├── fs.js          File System Access API helpers and safe move
        ├── persist.js     IndexedDB storage for saved folder handles
        ├── tags.js        Color and technical tags, badges, local storage
        ├── sample.js      Offline canvas sample photos
        ├── exif.js        EXIF camera data and date metadata reader
        ├── render.js      Stage, lazy filmstrip thumbnails, dock rendering
        ├── gestures.js    Drag, swipe, flick, Tap Nav, and focal zoom controls
        ├── actions.js     Folder loading, moves, trash, restore, undo, sort
        ├── app.js         Event listeners, keyboard shortcuts, boot sequence
        └── shell.js       Window controls, menu bar menus, clock
```

## Documentation

- [GUIDE.md](GUIDE.md): Find where to edit headlines, button copy, colors, icons, and behavior.
- [DESIGN.md](DESIGN.md): Color contrast values, dials, glass surface cap, and spring parameters.
- [CHANGELOG.md](CHANGELOG.md): Version history and changes.

## License

Licensed under the [Apache License, Version 2.0](LICENSE).

Copyright © 2026 Rey Florencio • © 2026 Ninetyn Innovations
