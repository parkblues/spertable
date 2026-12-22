<div align="center">

<img src="assets/icon.svg" alt="SPERTABLE icon" width="96" height="96">

# SPERTABLE

**A local photo organizer that runs in your browser.**<br>
Open a folder, review each photo, and sort it with one key.

![Version](https://img.shields.io/badge/version-2.2_stable-2ea44f)
![Folder access](https://img.shields.io/badge/folder_access-Chrome_%7C_Edge-4285F4)
![Build](https://img.shields.io/badge/build_step-none-555555)
[![License](https://img.shields.io/badge/license-Apache_2.0-blue)](LICENSE)

[Quick start](#quick-start) · [Features](#features) · [Shortcuts](#keyboard-shortcuts) · [Technical notes](#technical-notes) · [Deploy](#deploy-on-github-pages) · [Troubleshooting](#troubleshooting)

</div>

---

## Overview

SPERTABLE helps you sort a folder of photos without uploading them. Move your selects into pinned folders with keys <kbd>1</kbd> to <kbd>9</kbd> or by drag and drop. Send rejects to a `_Trash` subfolder, where you can restore them later.

- **No install, build step, or server.** Open `index.html` and start.
- **Files stay on your device.**
- **Your session comes back.** The app remembers the last source folder and pinned destinations. Use **Reset** in the menu bar to forget them.

```mermaid
flowchart LR
    S[Source folder] -->|keys 1 to 9, click, or drag| D[Pinned destination folders]
    S -->|Del or Backspace| T[_Trash subfolder]
    T -->|Restore| S
```

## Quick start

1. Open `index.html` directly in **Chrome** or **Edge**.
2. Click **Open Local Folder** and pick a folder of photos.
3. Click **Add Folder** in the destinations sidebar. You can pin an existing subfolder, create a new one, or pick another folder on disk.
4. Press <kbd>1</kbd> to <kbd>9</kbd> to move the active photo, or <kbd>Del</kbd> to reject it.

> [!TIP]
> To test the interface without touching local files, click **Try Sample Photos**. This works in any modern browser.

> [!IMPORTANT]
> SPERTABLE moves real files on your disk. Keep a backup of photos you cannot replace.

## Features

### Review

- **Formats:** `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif`, `.bmp`, `.svg`.
- **Metadata:** readable date, plus camera, focal length, aperture, shutter speed, and ISO when present in EXIF.
- **Zoom:** toolbar buttons, <kbd>Z</kbd>, <kbd>Ctrl</kbd> + wheel, or double-click around the pointer.
- **Navigation:** arrow keys, or swipe and flick with pointer gestures.
- **Filmstrip:** lazy-loaded, downscaled thumbnails keep larger folders responsive.

Press <kbd>G</kbd> or use the toolbar toggle to switch pointer modes:

| Mode | Behavior | Use it to |
| --- | --- | --- |
| **Grab Hand** | Drag to pan while zoomed | Inspect detail in one photo |
| **Tap Nav** | Grab is disabled; tap left or right to change photo and keep zoom | Compare the same area across photos |

### Organize

- **Move:** click a destination, press <kbd>1</kbd> to <kbd>9</kbd>, or drag the photo onto a folder row.
- **Reject:** send a photo to `_Trash` inside the source folder.
- **Restore:** inspect `_Trash` at any time and return photos to the source folder.
- **Undo:** reverse the most recent move, trash, or restore with <kbd>Ctrl</kbd> + <kbd>Z</kbd> (<kbd>Cmd</kbd> + <kbd>Z</kbd>) or the **Undo** button.

### Tag, sort, and filter

| Tag group | Tags and keys |
| --- | --- |
| Color | Cyan <kbd>Q</kbd>, Magenta <kbd>W</kbd>, Yellow <kbd>E</kbd>, Purple <kbd>R</kbd> |
| Technical | Blurry <kbd>&#92;</kbd>, Over Exposure <kbd>]</kbd>, Under Exposure <kbd>[</kbd>, Noisy <kbd>P</kbd>, Invalid Photo <kbd>I</kbd> |

Pressing the active color key again clears that color. A technical tag key toggles its tag.

Badges appear on the stage and on the 72px thumbnails. Tags persist per photo.

Open the **Sort** popover to order photos by **Name**, **Newest**, **Oldest**, or **Largest**. Your current photo stays selected. The same popover filters by tag:

- Tags **inside** a group combine with **OR**.
- **Across** groups, they combine with **AND**.

For example, selecting Cyan, Magenta, and Blurry shows photos that are *(Cyan or Magenta) and Blurry*.

### Interface

- **Desktop window shell:** menu bar, working traffic lights (close, minimize, fullscreen), destinations sidebar, and status bar.
- **Narrow screens:** the shell folds into a stacked page.
- **Themes:** neutral light and dark workspaces. The default follows your system, and your choice is saved.
- **Shortcut panel:** keyboard list and icon legend, from the menu bar or <kbd>?</kbd>.
- **Fonts:** the platform system font stack, with no bundled webfont and no external font requests.

## Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Previous or next photo | <kbd>←</kbd> / <kbd>→</kbd> |
| Move photo to destination 1 to 9 | <kbd>1</kbd> to <kbd>9</kbd> |
| Move photo to `_Trash` | <kbd>Del</kbd> or <kbd>Backspace</kbd> |
| Undo last move, trash, or restore | <kbd>Ctrl</kbd> + <kbd>Z</kbd> (<kbd>Cmd</kbd> + <kbd>Z</kbd>) |
| Toggle zoom (Fit or 200%) | <kbd>Z</kbd> |
| Toggle Grab Hand or Tap Nav | <kbd>G</kbd> |
| Open source folder | <kbd>O</kbd> |
| Tag Cyan, Magenta, Yellow, Purple | <kbd>Q</kbd> / <kbd>W</kbd> / <kbd>E</kbd> / <kbd>R</kbd> |
| Tag Blurry, Over Exposure, Under Exposure | <kbd>&#92;</kbd> / <kbd>]</kbd> / <kbd>[</kbd> |
| Tag Noisy, Invalid Photo | <kbd>P</kbd> / <kbd>I</kbd> |
| Open or close shortcut panel | <kbd>?</kbd> |
| Close dialog or menu | <kbd>Esc</kbd> |

## Technical notes

### Browser support

| Capability | Chrome and Edge | Other modern browsers |
| --- | :---: | :---: |
| Sample photo mode | Yes | Yes |
| Read and write local folders | Yes | No |
| Restore saved folders | Yes | No |

Folder access uses the **File System Access API**. It works when `index.html` is opened from disk, or served over HTTPS or localhost. It does not work inside a restricted iframe.

### Where your data lives

| Data | Location |
| --- | --- |
| Photos | Your disk, in the folders you choose |
| Source and destination folder handles | IndexedDB |
| Tags and theme | `localStorage` |

The browser asks for folder permission again after a restart. Click **Reconnect** on the banner to grant it.

### How moves work

SPERTABLE uses the browser's native `move()` method, which preserves the file's modified timestamp. When needed, it falls back to a copy that is verified by file size.

> [!NOTE]
> - The copy fallback may not keep the original modified timestamp, because browsers offer no way to set it.
> - A size check confirms the byte count. It is not a checksum of the contents.
> - Browsers cannot send files to the operating system Recycle Bin or Trash. Rejected photos stay in `_Trash` inside the source folder.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| **Open Local Folder** does not work | Use Chrome or Edge, outside a restricted iframe. |
| Saved folders do not load after a restart | Click **Reconnect** and allow access. |
| A rejected photo is not in the Recycle Bin | Look in the `_Trash` subfolder of the source folder. |
| You want to start with no saved folders | Click **Reset** in the menu bar. |
| Tags or theme are missing | Check that you use the same browser and address. Clearing site data removes them. |

## Deploy on GitHub Pages

This is a static site with no build step, server, or dependencies.

1. Push the files to a GitHub repository on the `main` branch.
2. Open the repository **Settings**, then **Pages**, and set **Source** to **GitHub Actions**.
3. The included workflow, `.github/workflows/pages.yml`, publishes the app on every push to `main`.
4. Open the URL from the workflow run or the repository's Pages settings.

**Without Actions:** set **Source** to **Deploy from a branch**, choose branch `main`, and folder `/ (root)`.

All paths are relative, so the app also works from a project URL such as `https://name.github.io/repo/`. Folder access still needs Chrome or Edge in a secure context. Sample photos work in any modern browser.

## Project layout

<details>
<summary><strong>Show the file tree</strong></summary>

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

</details>

## Documentation

| File | Read it for |
| --- | --- |
| [GUIDE.md](GUIDE.md) | Where to edit headlines, button copy, colors, icons, and behavior |
| [DESIGN.md](DESIGN.md) | Color contrast values, dials, glass surface cap, and spring parameters |
| [CHANGELOG.md](CHANGELOG.md) | Version history and changes |

## License

Licensed under the [Apache License, Version 2.0](LICENSE).

Copyright © 2026 Rey Florencio • © 2026 Ninetyn Innovations
