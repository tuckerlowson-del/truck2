# RigRoad: Long Haul Life

Android APK and Linux AppImage packaging for the RigRoad 3D trucking game.

**Repository:** https://github.com/tuckerlowson-del/truck2

## Source layout required

The original game archive must be extracted into the repository root. It must include:

- `index.html`
- `js/`
- `css/`
- `img/`
- `lib/`
- `fonts/`

The build configuration in this repository packages those local assets; it does not recreate missing game source files.

## Build outputs

GitHub Actions builds:

- `RigRoad-Android.apk` — debug-signed APK for testing.
- `RigRoad-Linux.AppImage` — Linux x86_64 AppImage.
- `SHA256SUMS.txt` — checksums.

Builds are published under GitHub Releases after the full game source is committed to `main`.

## Local build

Requirements: Node.js 24+, npm, Java 21, and Android SDK Platform 37.

```bash
npm install
npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

For Linux:

```bash
npm run linux
```

## Important

This repository currently contains packaging/build configuration only. Add the extracted game files listed above before expecting either platform build to succeed.
