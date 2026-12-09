# Rift Runner 3D: Sky Adventure — Android Studio Build Guide

The `/android` directory is a complete, ready-to-build Android Studio (Gradle + Kotlin) project that runs the exact 3D Three.js game from the web preview offline in hardware-accelerated landscape fullscreen with native Android haptic feedback (`AndroidBridge`).

## Build Steps
1. Sync the latest web game bundle into Android assets:
   ```bash
   npm run build:android
   ```
   This builds `dist/` and copies it into `android/app/src/main/assets/www/`.
2. Open the `/android` folder in **Android Studio** (Hedgehog / Ladybug / Meerkat or newer).
3. Wait for Gradle Sync to finish, then:
   - **Test APK on phone/emulator**: Click **Run (▶)** or **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
   - **Google Play Release AAB**: Click **Build > Generate Signed Bundle / APK > Android App Bundle**.
