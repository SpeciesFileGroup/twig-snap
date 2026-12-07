# TwigSnap

TwigSnap is a mobile app for capturing data from natural history collection specimens. Photograph specimens and their labels, read the catalog barcode and the label text on the device, and send the records to the TaxonWorks **Quick mobile material** task.

One codebase for Android and iOS: Expo SDK 58 (React Native 0.88, TypeScript), built from the
`twig-mobile-base` template.

| Capability          | Android                           | iOS                                             |
| ------------------- | --------------------------------- | ----------------------------------------------- |
| Camera              | VisionCamera                      | VisionCamera                                    |
| Barcodes in a photo | Google ML Kit                     | Apple Vision                                    |
| Label text (OCR)    | Google ML Kit Text Recognition v2 | Apple Vision (accurate, no language correction) |

Codes and text are read from the photo after it is taken (no live scanning). Everything runs offline:
records wait on the device until they are synced.

## How it works

1. **Connect:** in TaxonWorks, open Quick mobile material and show its QR code; the app scans it and opens a
   session (a task_token, kept in memory only).
2. **Capture:** take or pick photos of a specimen; the barcode becomes the record's identifier and the label
   text its transcription, both editable.
3. **Sync:** the sync button sends each record to the task, one request per photo. TaxonWorks creates the
   collection object (or finds it by catalog number) and attaches the images.

## Project structure

```
src/
  config.ts            the app's TaxonWorks task and database file (its name is `expo.name` in app.json)
  app/                 Expo Router routes only: thin files that render feature screens
  db/                  SQLite: client.ts (getDatabase), migrations.ts (schema), openDatabase.ts
  features/            one folder per capability; public API in index.ts
    auth/              task QR code → session in memory
    capture/           camera screen, photo pipeline, LabelEngine (native analyzer)
    ocr/               turning recognized lines into a transcription
    records/           records, their photos and SQLite persistence, list and detail UI
    settings/          persisted preferences, Settings screen
    sync/              sync engine, TaxonWorks transport, status bar
  shared/              no feature knowledge: api/ (TaxonWorks clients), components/ (UI kit),
                       device/ (camera, haptics, files), hooks/ (global hooks, e.g. useAppTheme),
                       theme/ (design tokens: colors, fonts), utils/
modules/
  label-analyzer/      local Expo module: barcodes + text lines in a photo (ML Kit / Vision)
  code-reader/         local Expo module: barcodes only, used to scan the session QR code
```

Inside a feature:

```
features/<name>/
  index.ts             public API: the only file other code imports
  types.ts             the feature's types
  store.ts             its state (zustand), if any
  components/          UI pieces
  screens/             whole screens
  hooks/               React hooks
  utils/               pure functions: data in, data out (rules, formatting, parsing)
  data/                storage on the device (SQLite, files)
  services/            everything with side effects: TaxonWorks, native modules, multi-step processes
  __tests__/
```

Only `index.ts`, `types.ts` and `store.ts` live at the root of a feature; a folder exists only when the
feature has something for it.

### Rules

- Dependencies point one way: `app → features → shared`. `shared` never imports features, the database or
  `config.ts`.
- Outside a feature (or `shared/api`, `shared/device/camera`, `shared/hooks`, `shared/theme`), import
  only its public API (`@/features/records`, `@/shared/api`), never its internals
  (`@/features/records/store`). Both rules are enforced by ESLint (`no-restricted-imports`).
- Features talk through explicit contracts: `LabelEngine` (capture), `SyncTransport` (sync).
- Secrets are never persisted: settings store only preferences (server URL, capture options); the session
  lives in memory.

## Development

Requires Node.js (the version in `.nvmrc`, also used by CI).

```sh
npm install
npm run check        # typecheck + lint + unit tests
npm run format       # prettier
npm start            # Metro, for a development build
```

CI (`.github/workflows/check.yml`, GitHub Actions) runs `npm run check`, Prettier and `expo-doctor` on every
pull request and on main. Builds are local, or on GitHub Actions on demand: no EAS or other cloud services.

To get an APK without building locally, run the **Build Android** workflow from the Actions tab ("Run workflow").
When it finishes, download `twigsnap-device-<commit>` from the run's Artifacts section (a zip with the APK,
kept 14 days). It builds the same APK as `npm run build:apk` and publishes nothing.

The app uses custom native modules, so it does not run in Expo Go: use a development build
(`npx expo run:android` / `npx expo run:ios`) or the release build below.

`android/` and `ios/` are generated by `expo prebuild` (Continuous Native Generation) and are not committed:
configure native behavior in `app.json` / config plugins.

### Android APK (Linux / WSL)

Requires JDK 21 and the Android SDK (platform 36, build-tools 36, CMake 3.30.5), e.g. via `~/.android-env.sh`.

```sh
. ~/.android-env.sh
npm run build:apk            # → build/twigsnap-device.apk    (phones and ARM emulators)
npm run build:apk:emulator   # → build/twigsnap-emulator.apk  (x86_64 emulators, Intel/AMD computers)
```

On an Apple Silicon Mac the Android emulator is ARM: install `twigsnap-device.apk` there.

Release builds are signed with the debug key and include the JS bundle (no Metro needed).

From WSL, install on the Windows emulator or a USB device through the Windows `adb.exe`:

```sh
adb.exe install -r "$(wslpath -w build/twigsnap-emulator.apk)"
```

### iOS (macOS)

```sh
bundle install               # once: the CocoaPods version pinned in the Gemfile
npx expo run:ios --device    # Xcode + CocoaPods; iOS 16.4+
```

`npx expo run:ios` runs `bundle exec pod` once the Gemfile's gems are installed, and falls back to the
global `pod` otherwise (the Gemfile also pins a `json` gem that keeps `pod install` working).

### Emulators and simulators

The camera decides what can be tested:

| Where            | Camera                                     | Scan the session QR code | Capture             |
| ---------------- | ------------------------------------------ | ------------------------ | ------------------- |
| Android emulator | virtual: a 3D scene or the computer webcam | yes, through the webcam  | camera or gallery   |
| iOS Simulator    | none ("No camera available")               | no: use a real iPhone    | gallery photos only |
| Real phone       | yes                                        | yes                      | camera or gallery   |

- **Android emulator:** create one in Android Studio (Device Manager). To use the computer's webcam,
  open Device Manager → Edit → Advanced settings and set the back camera to **Webcam0**; then show it
  the QR code or a label. `npx expo run:android` builds a development build for the emulator's
  architecture, so it works on any emulator.
- **iOS Simulator:** `npx expo run:ios` opens one (`--device` lists simulators and connected iPhones).
  Without a camera, test capture by adding photos from the gallery (drag images onto the simulator
  to put them in Photos). Barcodes are read from them as on a phone: in the simulator the native
  modules switch to a Vision barcode revision that runs on the CPU. Label text (OCR) has no such
  fallback and is not verified there: check it on a real iPhone. The session QR code also needs one.
- **Real iPhone:** set the signing team in `app.json` (`ios.appleTeamId`; a free Apple ID's personal
  team works for development). Choosing it in Xcode also works, but `expo prebuild --clean` discards
  it.
