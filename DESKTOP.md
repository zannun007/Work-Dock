# Workdock for Windows

Workdock is a local-first app. All data stays on the computer, in IndexedDB.
There is no server, no API, no login and no cloud sync. The Windows app is the
same React app as the website, wrapped in an Electron window.

## Install

1. Run `Workdock-Setup.exe`.
2. Windows may show a SmartScreen warning, because the installer is not signed.
   Choose "More info", then "Run anyway".
3. Choose the install folder, or keep the default.
4. Start Workdock from the Start Menu or the desktop shortcut.

Use the normal window buttons to minimize, maximize and close. The window
remembers its size and position. A close stops the app but keeps your data.

## Where the data lives

```
%APPDATA%\Workdock\             window size and position
%APPDATA%\Workdock\IndexedDB\   projects, tasks and subtasks
```

The app opens `dist` on the address `app://workdock/index.html`. This address
is the same after every start and every update, so IndexedDB keeps the data.
The app never uses `file://`.

An update installs over the old version and leaves `%APPDATA%\Workdock` alone.
An uninstall also keeps this folder, so a reinstall finds the old data.

## Move data between the website and the app

The two copies do not share a database. Move data with the JSON backup:

1. In the website, open Settings and choose Export. You get
   `workdock-backup-YYYY-MM-DD.json`.
2. In the Windows app, open Settings, choose Restore and pick that file.
   Choose `Merge` to add the data, or `Replace` to erase and load the file.
3. To go back, export from the app and restore the file in the website.

## Build from source

Needs Node.js 20 or newer. No Rust and no other tools.

```bash
npm install
npm run desktop            # builds dist, then opens the desktop window
npm run desktop:unpacked   # builds release/win-unpacked/Workdock.exe
npm run desktop:installer  # builds release/Workdock-Setup.exe
```

The installer is written to `release/Workdock-Setup.exe`. The build is x64 and
runs on Windows 10 and Windows 11.

## What is added

| File | Job |
|---|---|
| `electron/main.cjs` | Window, `app://workdock` file server, window state, menu removal |
| `electron/preload.cjs` | Sets `window.workdock`, so the app knows it is the desktop copy |
| `build/icon.png` | App and installer icon, 512x512, made from `public/icon-512.png` |
| `src/types/desktop.d.ts` | Type for `window.workdock` |
| `src/main.tsx` | Skips the service worker in the desktop app |

The website is unchanged: `deploy/worker.js`, `public/sw.js` and the Vite build
still work as before. The service worker is not used in the desktop app, because
the app reads its files from disk and must not run two caches.

## Test the shell without a visible window

```bash
npm run build
WORKDOCK_SMOKE=1 npx electron .
```

It prints one line with the origin, the page title, the database stores and
whether the page mounted.
