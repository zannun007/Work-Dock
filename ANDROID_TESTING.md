# Workdock Android testing report

Date: 2026-12-11
APK: `Workdock.apk`, build `android-v1.4.0`, from GitHub Actions run 48860031770

## What was checked, and how

| Check | Result | How |
| --- | --- | --- |
| Type check and web build | Pass | `npm run build` on the build machine and in the workflow |
| Capacitor sync | Pass | `npx cap sync android` copies `dist` into `android/app/src/main/assets/public` |
| Android build | Pass | `./gradlew assembleRelease` on a Linux runner with Java 21, SDK platform 37 and build tools 37 |
| APK signature | Pass | `apksigner verify --print-certs`: V2 signer `CN=Workdock, O=Workdock, C=US`, SHA-256 `b9ecec7b5bf61b0386b40a523983bfc447419e89488e776e0743c05b454ac2e8` |
| App id and version | Pass | `aapt2 dump badging`: `com.workdock.app`, versionName `1.4.0`, versionCode `10400`, label `Workdock` |
| SDK levels | Pass | compileSdk 37, targetSdk 37, minSdk 26 (Android 8.0) |
| Same web files as the other builds | Pass | Every file in `dist/assets` matches the files inside `assets/public/assets` in the APK, by name and size |
| App configuration inside the APK | Pass | `assets/capacitor.config.json` holds `androidScheme: https`, `hostname: localhost`, `adjustMarginsForEdgeToEdge: auto` |
| Public download | Pass | Anonymous `GET` of the release asset returned `200` and 4,446,517 bytes |
| File hash | — | SHA-256 of the downloaded file: `1a2b5cb23999da249ec818ea5a57386c7b9c8e19735d89a63fe92acdf94f3d29` |
| Icon and splash | Built, not seen on a phone | 74 images written by `@capacitor/assets` from `public/icon.svg` |

## What was not checked, and why

There is no Android phone or emulator on the build machine, and an emulator
image cannot prove how the app feels on a real phone. These items are therefore
**not verified**:

- Installing the APK on a phone, and the first start.
- The launcher icon, the splash screen and the status bar area on a real screen.
- Creating a project, a task and a subtask with touch input.
- The task menu on long press, and the bottom sheet.
- The hardware back button, and the keyboard when a text field opens.
- IndexedDB data after a restart, and after installing an update over the app.
- The Android file picker on import, and the share sheet on export.
- Scrolling smoothness and horizontal overflow on a narrow screen.

Each of these has a code path that TypeScript checks and that reuses code the
website and the Windows app already run, but a build is not a run.

## How to check on your phone in five minutes

1. Install `Workdock.apk` from the release.
2. Add a project, a task and a subtask. Close the app from the task switcher.
3. Open it again. The rows must still be there.
4. Settings → Export → save the file. Settings → Import → pick the same file
   and choose **Merge**. The counts must not change.
5. Press the back button with the project drawer open. The drawer must close
   and the app must stay open.
6. Install the next APK over the old one. The data must still be there.

Tell me the step that fails, with the phone model and the Android version, and
I will fix it.

## Known limits

- The APK has no native libraries, so Android does not tie it to a CPU type. It
  installs on 64-bit ARM phones, and also on other devices. The Gradle config
  asks for `arm64-v8a` only.
- The signing key is public, in `android/keystore.properties`. This is fine for
  sharing the APK, and not safe for the Play Store.
- Android may stop the app in the background to save memory. IndexedDB keeps the
  data, so nothing is lost.
