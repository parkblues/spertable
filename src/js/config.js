(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};

  // Edit app identity, supported formats, and shared UI copy here.
  S.CONFIG = {
    APP_NAME: 'SPERTABLE',
    TRASH_DIR_NAME: '_Trash',
    THEME_STORAGE_KEY: 'spertable-theme',
    THUMB_MAX_SIZE: 128,
    SUPPORTED_EXTS: {
      '.jpg': true,
      '.jpeg': true,
      '.png': true,
      '.webp': true,
      '.gif': true,
      '.avif': true,
      '.bmp': true,
      '.svg': true
    },
    COPY: {
      openFolderLabel: 'Open Local Folder',
      emptyTitleNoFolder: 'Open a local photo folder',
      emptyBodyNoFolder: 'Open a folder in Chrome or Edge to preview photos, move selects into folders, and sort without a server.',
      emptyNoteTrash: 'Deleted photos move to a _Trash subfolder you can inspect and restore from anytime.',
      browserWarning: 'Direct local folder access requires Chrome or Edge opened directly from disk (not inside a restricted iframe). You can still try sample photos below.',
      sampleButtonLabel: 'Try Sample Photos',
      sampleTagLabel: 'Sample photos',
      statusEngineText: 'SPERTABLE V2.1 | Local browser mode | Files stay on your device',
      emptyTitleTrash: '_Trash is empty',
      emptyBodyTrash: 'Photos you delete appear here so you can review or restore them.',
      emptyTitleDone: 'No photos left in this folder',
      pickAnyHintFs: 'Uses your browser folder picker to pin a folder anywhere on disk.',
      pickAnyHintSample: 'Sample mode uses sample subfolders below. Open a local folder in Chrome or Edge to pin folders from disk.',
      pickAnyHintUnsupported: 'Folder picker requires Chrome or Edge. In sample mode, create or pin sample subfolders below.'
    }
  };
})();
