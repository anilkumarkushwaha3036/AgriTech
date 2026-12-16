# AgriTech mobile

This directory contains the React Native client. See the [project README](../../README.md) for API setup and the web client.

## Android development

Use Node.js 22.12+, JDK 17 and the Android SDK versions in [android/build.gradle](android/build.gradle). Run all commands below from `App/agritech`.

```sh
npm ci
npm start
```

With an emulator running or a USB device connected, open a second terminal in this directory.

```sh
npm run android
```

If port 8081 is occupied, use the same alternate Metro port in both terminals, for example `npm start -- --port 8083` and `npm run android -- --port 8083`. Metro serves the development bundle. Changing Metro’s port does not change the API address.

## Connect to Express

Set `serverOrigin` in [src/config.ts](src/config.ts) without an `/api` suffix. Sessions are stored separately for each origin.

| Target | Origin |
| --- | --- |
| Deployed API | `http://13.201.19.147:8080` |
| Local server from an Android emulator | `http://10.0.2.2:5000` |
| USB device after `adb reverse tcp:5000 tcp:5000` | `http://127.0.0.1:5000` |
| Phone on the same Wi-Fi network | `http://<computer-lan-ip>:5000` |

For a local server on a different port, replace 5000 with the value of `PORT` in `Backend/.env`. The release network policy allows cleartext traffic only to the configured deployment IP. Use HTTPS for deployment and keep Razorpay secrets and database credentials on the server.

## Code layout

- [App.tsx](App.tsx) manages navigation, session state and the booking sheet.
- [src/api.ts](src/api.ts), [src/session.ts](src/session.ts) and [src/resources.ts](src/resources.ts) handle requests, secure session storage and list refreshes.
- [src/welcome](src/welcome/) contains Home, sign-in and registration.
- [src/marketplace](src/marketplace/) contains search, listing photos and service categories.
- [src/booking](src/booking/) handles scheduling, totals, checkout and payment retries.
- [src/tracking](src/tracking/) displays bookings, incoming requests and status updates.
- [src/dashboard](src/dashboard/) contains account, listing and labour settings.

## Equipment photos

[photos.ts](src/marketplace/photos.ts) resolves the image links supplied by each listing. It checks for an exact match in [the bundled originals](src/assets/equipment/) before requesting a remote image. New links and relative `/uploads/` paths work without a rebuild. If a photo fails, the app tries the next one on the listing. When replacing a photo at an existing URL, update the bundled copy too, or publish the new photo under a different URL.

## Checks and APK builds

```sh
npm run typecheck
npm run lint
npm test -- --runInBand
```

Build from PowerShell on Windows.

```powershell
cd android
.\gradlew.bat :app:assembleDebug
.\gradlew.bat :app:assembleRelease
```

On macOS or Linux use `./gradlew`. APKs are under `android/app/build/outputs/apk/`. Windows builds keep native intermediates in the Gradle user home to avoid long paths and sync locks.

The standard debug build loads JavaScript from Metro. For a test device without Metro, run `.\gradlew.bat :app:assembleDebug -PbundleDebugJs=true`. This packages JavaScript and photos in the debug APK and uses the release network policy. The API still requires a network connection.

The release variant currently uses the development signing key. Configure a private release key before distribution.
