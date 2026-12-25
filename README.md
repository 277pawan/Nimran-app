# Plotline Employee Portal

An Expo and React Native starter for the Plotline employee sign-in, registration, and password recovery experience. It is designed to run on a physical Android phone with Expo Go; an Android emulator is not required.

> **Backend status:** This is a UI prototype. Email/password sign-in, Google sign-in/sign-up, registration, email verification, and password recovery are not connected to a backend. For preview navigation, enter any valid email and a password of at least 6 characters; the Google buttons also enter demo mode and do not authenticate with Google. Validation messages appear inline, and no account data is sent or saved.

## Requirements

- Node.js LTS (Node 20 or newer recommended)
- npm
- Android phone with Expo Go installed from Google Play
- For USB mode: Android Platform Tools (`adb`) and USB debugging enabled on the phone

No Android Studio or emulator is required for Expo Go.

## Install and run

From the project directory:

```bash
npm install
npm start
```

In the Expo terminal, press `?` to see CLI shortcuts. Use the `--lan` or `--localhost` commands below to choose how the phone connects.

### Open on a phone over Wi-Fi (recommended)

1. Connect the computer and phone to the same Wi-Fi network.
2. Start Metro:

   ```bash
   npm run start:lan
   ```

3. Open **Expo Go** on the Android phone and scan the QR code shown in the terminal.
4. If the QR code cannot be reached, check that the computer firewall allows the development server, or use USB mode.

### Open on a phone with a USB data cable

1. Install Android Platform Tools and confirm `adb` is available:

   ```bash
   adb version
   ```

2. On the phone, enable **Developer options** and **USB debugging**, connect the data cable, and accept the debugging prompt.
3. Confirm the phone is listed:

   ```bash
   adb devices
   ```

4. Forward Expo's Metro port to the phone and start the local-only server:

   ```bash
   adb reverse tcp:8081 tcp:8081
   npm run start:usb
   ```

5. Open Expo Go. If it does not open the project automatically, open this development URL on the phone:

   ```text
   exp://127.0.0.1:8081
   ```

   You can launch the URL through Android Debug Bridge as well:

   ```bash
   adb shell am start -a android.intent.action.VIEW -d "exp://127.0.0.1:8081"
   ```

Keep the USB connection and Metro terminal running while using the app. If you restart Metro, run `adb reverse tcp:8081 tcp:8081` again.

## Check the project

```bash
npm run typecheck
```

## Create an installable Android build

Expo Go is for development. To create a standalone installable APK without opening an emulator:

1. Create/sign in to an Expo account at [expo.dev](https://expo.dev).
2. Install or invoke the EAS CLI and sign in:

   ```bash
   npx eas-cli@latest login
   ```

3. Start an internal Android APK build:

   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```

4. When the cloud build finishes, download the APK from the build page and install it on the phone. For a USB-connected device, you can also install a downloaded APK with:

   ```bash
   adb install path/to/plotline-preview.apk
   ```

The `production` EAS profile creates an Android App Bundle (AAB) suitable for store submission:

```bash
npx eas-cli@latest build --platform android --profile production
```

Cloud builds require an Expo account and the first build may ask to configure Android signing credentials. No build is run by `npm start`, and no simulator is launched.

## Project structure

```text
.
├── App.tsx
├── app.json
├── eas.json
├── assets/                       # Expo starter icon/splash placeholders
├── src/
│   ├── components/               # Shared form fields, buttons, shell, and card
│   ├── features/
│   │   ├── auth/
│   │   │   ├── AuthFlow.tsx      # Small screen-state coordinator
│   │   │   ├── authUtils.ts      # Shared email validation
│   │   │   └── screens/          # Sign-in, registration, and recovery screens
│   │   └── dashboard/
│   │       ├── DashboardNavigator.tsx
│   │       ├── data/             # Clearly marked sample dashboard data
│   │       └── screens/          # Home preview and placeholder tabs
│   └── theme.ts                  # Shared colors
└── README.md
```

The Plotline mark in the app header is a temporary, code-drawn placeholder. Replace it and the Expo starter images in `assets/` with approved brand assets before release.

The dashboard currently includes sample KPI cards, a schedule preview, and Home, Leads, Meetings, Plots, and Account tabs. Home displays sample data; the other tabs are placeholders. The Google mark is presentational only until Google OAuth is configured.

## Connecting a backend

Keep API calls out of presentation components as the backend is added. A good next step is an `src/features/auth/services/` module for sign-in, registration, requesting a recovery email, and resetting a password, plus typed request/response models. Replace the demo messages only when those endpoints and recovery-code verification are available. Do not treat the current local form validation as authentication or persist real passwords in the app.
# Nimran-app
