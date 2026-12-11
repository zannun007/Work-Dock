# Desktop build: test report

Date: 2026-12-11. Version 1.4.0.

## What I ran

| Check | Result |
|---|---|
| `npm run build` (typecheck + Vite build) | Pass |
| Desktop shell, source build: `WORKDOCK_SMOKE=1 npx electron .` | Pass. Origin `app://workdock`, title `Workdock`, bridge `ok`, page mounted |
| Database created by the app on `app://workdock` | Pass. Stores: `preferences`, `projects`, `subtasks`, `tasks` |
| Desktop shell, packaged build: `release/win-unpacked/Workdock.exe` with the same check | Pass. Same result, fresh data folder |
| `Workdock.exe` file type | Pass. PE header, machine `0x8664` (x64), MZ signature |
| `Workdock-Setup.exe` file type | Pass. PE header, MZ signature. The NSIS installer stub is 32-bit by design; it installs the x64 app |
| Installer version data | Pass. ProductName `Workdock`, FileVersion `1.4.0` |
| Custom icon in `Workdock.exe` | Pass. Extracted the icon and looked at it: blue "W" mark from `public/icon-512.png` |
| Installer file size | 126,193,873 bytes (about 120 MB) |

The smoke check is a short flag in `electron/main.cjs`. It loads the page with
no visible window, reads the page title, checks `window.workdock`, opens the
database and lists the stores, then quits.

## What I did not run

- **The installer itself.** I did not install or uninstall the app, because that
  changes your Start Menu, desktop and registry. Run `Workdock-Setup.exe` to
  check the install, the shortcuts and the uninstaller.
- **The visible window.** The checks ran without a window. I did not look at the
  app window, the window buttons, or the window size memory.
- **Feature clicks in the desktop window.** Project, task and subtask creation,
  liveQuery updates, backup export and both restore modes were checked earlier
  in the browser on the same code. I did not repeat them in Electron.
- **An update over an installed copy.** The data folder `%APPDATA%\Workdock` is
  outside the install folder, so an update does not touch it. I did not test
  this with two real installers.

## Expected results when you install

- Windows shows a SmartScreen warning, because the installer is not signed.
  Choose "More info", then "Run anyway".
- The app opens in its own window with normal minimize, maximize and close
  buttons.
- The window returns to its last size and position.
- Data is stored in `%APPDATA%\Workdock\IndexedDB`.
- A new install starts with an empty list. Export from the website, then restore
  that file in the app to move your data.
