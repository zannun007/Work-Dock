# Workdock for Android

Workdock on Android is the same React app as the website and the Windows app,
wrapped in a Capacitor shell. All data stays on the phone, in IndexedDB.
There is no server, no API, no login and no cloud sync.

## Install the APK

1. Download `Workdock.apk` from the latest release:
   https://github.com/zannun007/Work-Dock/releases
2. Open the file on the phone. If Android asks, allow installs from that app
   (Chrome or Files): **Settings → Apps → Special access → Install unknown apps**.
3. Android may warn that the app is from an unknown developer. Choose
   **Install anyway**. The APK is signed with a public key, not a Play Store key.
4. Start **Workdock** from the home screen or the app list.

Needs Android 8.0 or newer on a 64-bit ARM phone. Almost every phone since 2017
is 64-bit ARM.

A new version installs over the old one and keeps your data. Do not uninstall
the app to update it.

## Where the data lives

```
/data/data/com.workdock.app/app_webview/Default/IndexedDB/   projects, tasks, subtasks
```

The app opens its own files on a fixed address, `https://localhost`. The
address is the same after every start and every update, so IndexedDB keeps the
data. The app never uses `file://`.

Android may clear app data only if the user does it, or if the app is
uninstalled. Make a backup now and then.

## Move data between the phone, the website and Windows

The three copies do not share a database. Use the JSON backup:

1. **Export:** Settings → Data → **Export**. The phone opens the system sheet.
   Save the file to Drive, Files or send it to yourself.
2. **Import:** Settings → Data → **Import**, choose the file, then **Merge** to
   add it or **Replace** to erase and load it.
3. The same file works on the website and in the Windows app, and the reverse.

## Build the APK

Android builds need Node.js 24 or newer and the Android SDK. The build on a
Windows machine needs Android Studio or the command line tools. This repo
builds on GitHub Actions, where all of it is installed by the workflow.

```bash
npm install
npm run android:sync     # build the web app, then copy it into android/
npm run android:apk      # build android/app/build/outputs/apk/release/app-release.apk
npm run android:assets   # rebuild icons and splash from public/icon.svg
```

The APK is named `app-release.apk`. Copy it to `Workdock.apk` to share it.

### Build on GitHub Actions (no Android SDK needed)

Workflow: `.github/workflows/android.yml`.

- **Actions → Android APK → Run workflow.** Leave the tag field empty to only
  build and keep `Workdock.apk` as an artifact.
- To publish, type the release tag, for example `android-v1.4.0`. The workflow
  creates that release and attaches `Workdock.apk`.
- A push of a tag that starts with `android-v` also builds and publishes.

The workflow installs Java 21, the Android SDK platform 37 and build tools 37,
then runs `./gradlew assembleRelease`. It checks the signature with `apksigner`
and prints the app id, version and phone support with `aapt2` before upload.

## Signing key

`android/workdock-release.jks` and `android/keystore.properties` are in the
repository on purpose. Every build uses the same key, so each update installs
over the last one and keeps the data.

This key is for sideloading only. Anyone can read it, so never use it for the
Google Play Store. A Play key must stay private.

## App configuration

| Item | Value |
| --- | --- |
| App id | `com.workdock.app` |
| App name | Workdock |
| Version | 1.4.0 (versionCode 10400) |
| Phone support | 64-bit ARM (`arm64-v8a`), Android 8.0 or newer |
| Orientation | Portrait |
| Address in the WebView | `https://localhost` |
| Permissions | Internet only. The app itself needs no network. |
| `capacitor.config.ts` | App id, name, web folder, splash and status bar |

### Native behaviour

| File | Job |
| --- | --- |
| `capacitor.config.ts` | App id, name, web folder, fixed `https` address, splash and status bar |
| `src/lib/save-file.ts` | Backup export: download on the web, system save sheet on Android |
| `src/lib/platform.ts` | Tells the app that it runs on Android |
| `src/pages/app.tsx` | Android back button: closes a dialog, the drawer or the search, then sends the app to the background |
| `android/app/src/main/AndroidManifest.xml` | Portrait, `adjustResize` for the keyboard, launcher icon |
| `android/app/build.gradle` | Release signing, `arm64-v8a`, version |

The website is unchanged: `deploy/worker.js` and `public/sw.js` still work as
before. The Android app does not use a service worker, because it reads its own
files from disk.
