# Workdock

A calm, local-first project and task manager. It runs offline in the browser and as a Windows desktop app.
No account, no server, no cloud, no sync. Your data stays on your computer.

**[Download for Windows](https://github.com/zannun007/Work-Dock/releases/tag/v1.5.0)** — `Workdock-Setup.exe`, Windows 10 or 11, 64-bit.

**[Download for Android](https://github.com/zannun007/Work-Dock/releases/tag/android-v1.5.0)** — `Workdock.apk`, Android 8.0 or newer on a 64-bit ARM phone.

All releases: [github.com/zannun007/Work-Dock/releases](https://github.com/zannun007/Work-Dock/releases)

## Features

- **Projects** — create, rename, pin, reorder and delete. The sidebar shows a completion percentage for each project.
- **Tasks** — three states (Not started, In progress, Completed), four priorities, drag to reorder.
- **Subtasks** — a checklist under any task, with its own progress count.
- **Due dates** — a chip on the task, red when the task is overdue, and an overdue count in the project header.
- **Sort and filter** — manual order, priority or due date; all, open, done or overdue. Both choices are saved.
- **Search** — finds projects, tasks, subtasks and descriptions. Press `Ctrl K` or `/` to jump to it.
- **Undo** — a delete can be undone from the toast for a few seconds.
- **Keyboard** — `N` adds a task, `Alt+Up` and `Alt+Down` change project, `Esc` closes. The full list is in Settings.
- **Backup** — export and import a JSON file, by replace or by merge, with a reminder when the last backup is old.
- **Theme** — six themes: Light, Dark, Cupcake, Forest, Nord and Dim. Pick one in Settings.

## Your data

There is no backend. The app stores projects, tasks, subtasks and settings in **IndexedDB** through Dexie, in a database called `workdock`.

| Platform | Where the data lives |
| --- | --- |
| Windows app | `%APPDATA%\Workdock\IndexedDB` |
| Android app | app storage on the phone, `com.workdock.app` |
| Website | your browser storage for that site |

The copies do not share a database. Move data between them with the JSON backup: export on one side, import on the other. The same file works on all three.

The Windows app is not code-signed, so Windows shows a SmartScreen warning on first run. Choose **More info**, then **Run anyway**.

## Run from source

Needs Node.js 20 or newer. The Android scripts need Node.js 24 or newer.

```bash
npm install
npm run dev        # website, at 127.0.0.1:5173
npm run build      # type check and production build
npm run desktop    # build, then open the desktop window
```

## Build the Android APK

```bash
npm run android:sync   # build the web app, then copy it into android/
npm run android:apk    # build the release APK (needs the Android SDK)
```

The release APK is also built on GitHub Actions, so no Android SDK is needed
on your computer: **Actions → Android APK → Run workflow**. The workflow builds,
checks and publishes `Workdock.apk`. See [ANDROID.md](ANDROID.md).

## Build the Windows installer

```bash
npm run desktop:installer   # writes release/Workdock-Setup.exe
npm run desktop:unpacked    # writes release/win-unpacked/Workdock.exe
```

The build is x64 and targets Windows 10 and 11. It needs no Rust and no other tools.

## How it is built

| Layer | Technology |
| --- | --- |
| UI | React 19, TypeScript, Tailwind CSS v4, Radix UI, Lucide icons |
| Build | Vite 6 |
| Data | IndexedDB through Dexie (no server, no API) |
| Desktop shell | Electron, loading `app://workdock/index.html` for a stable origin |
| Android shell | Capacitor, loading the same build at `https://localhost` |
| Website | Cloudflare Worker serving the built files, with a service worker for offline use |

The desktop window and the website run the same code. Only `electron/` is new: it adds the window, the fixed `app://workdock` address and the window size memory. The app skips the service worker when it runs as the desktop app, so there is never a second cache.

## Documentation

- [ANDROID.md](ANDROID.md) — install the APK, data path, backup transfer, build and signing
- [ANDROID_TESTING.md](ANDROID_TESTING.md) — what was tested on Android and what was not
- [DESKTOP.md](DESKTOP.md) — install, data paths, backup transfer, build commands
- [DESKTOP_TESTING.md](DESKTOP_TESTING.md) — what was tested and what was not
- [TECHNICAL_DOCUMENTATION.md](TECHNICAL_DOCUMENTATION.md) — file by file
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — colours, spacing, type and motion
- [CHANGELOG.md](CHANGELOG.md) — what changed in each version
- [PROJECT_SPECIFICATION.md](PROJECT_SPECIFICATION.md) — the locked product rules

## License

No license is set yet, so the code is all rights reserved. Ask before you reuse it.
