# Rift Runner 3D: Sky Adventure — Android Studio Build Guide

The `/android` directory is a complete, ready-to-build Android Studio (Gradle + Kotlin, JDK 21) project that runs the exact 3D Three.js game from the web preview offline in hardware-accelerated landscape fullscreen with native Android haptic feedback (`AndroidBridge`).

## Requirements
- **JDK 21** (Temurin 21 or Android Studio JBR 21)
- **Gradle 8.11.1** (configured in `gradle-wrapper.properties`)
- **Android SDK Platform 35** & **Build Tools 35.0.0**

## Build Steps
1. Sync the latest web game bundle into Android assets:
   ```bash
   npm run build:android
   ```
   This builds `dist/` with relative `./` asset references and copies it into `android/app/src/main/assets/www/`.
2. Open the `/android` folder in **Android Studio** (Ladybug / Meerkat or newer).
3. Wait for Gradle Sync to finish, then:
   - **Test APK on phone/emulator**: Click **Run (▶)** or **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
   - **Google Play Release AAB**: Click **Build > Generate Signed Bundle / APK > Android App Bundle**.
