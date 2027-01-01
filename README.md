# Plotline Employee Portal

An Expo and React Native starter for the Plotline employee sign-in, registration, and password recovery experience. It is designed to run on a physical Android phone with Expo Go; an Android emulator is not required.

> **Backend status:** Email/password sign-in, registration, email verification, and password recovery call the API configured below. Google sign-in/sign-up remains a demo and does not authenticate with Google.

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
│   │       └── screens/          # Home, clients, property inventory, and placeholders
│   ├── api/                      # Auth, clients, and property/plot requests
│   └── theme.ts                  # Shared colors
└── README.md
```

The Plotline mark in the app header is a temporary, code-drawn placeholder. Replace it and the Expo starter images in `assets/` with approved brand assets before release.

The dashboard includes sample KPI cards and a schedule preview on Home, plus Home, Clients, Meetings, Plots, and Account tabs. Clients and Plots load live API data; Meetings and Account remain placeholders. The Google mark is presentational only until Google OAuth is configured.

## Connecting a backend

The auth API uses `EXPO_PUBLIC_API_BASE_URL` and sends requests to `/api/auth/...`. Create a root `.env.local` file (ignored by git) before starting Expo:

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.10:5000
```

Replace the example address with the computer's reachable IP. For a physical phone over Wi-Fi, connect the phone and computer to the same network, make the backend listen on `0.0.0.0:5000`, and allow port 5000 through the computer's firewall. Do not use `localhost` or `127.0.0.1` from a physical phone; those addresses refer to the phone itself.

For a USB-connected Android phone, forward the backend port with `adb reverse tcp:5000 tcp:5000` and use `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:5000`. For an Android emulator, use `http://10.0.2.2:5000`. Restart Expo after changing `.env.local` so the updated value is loaded.

The Plots tab calls `GET /api/properties?page=1&limit=20&search=...` and `GET /api/plots?property=<propertyId>&page=1&limit=20&search=...`; it adds `booking_status` when a status filter is selected. Requests include the stored bearer token when available. Property cards support `images`/`image` fields and show a built-in fallback when the API does not provide images. Plot actions use `POST /api/plots/<plotId>/lock`, `DELETE /api/plots/<plotId>/lock`, and `POST /api/plots/<plotId>/book`. Booking requires an existing sales client ID; buyer name, phone, and email are displayed from that client record and are not copied into the plot booking. The booking request contains plot-specific payment and billing details. Due dates are restricted to numeric `YYYY-MM-DD`. The form shows a loading state during submission, inline errors on failure, and a success toast only after the API confirms the plot is booked. Booked plot details display the current linked client details and payment fields returned by the plot API; if the plot list omits them, the details view loads `GET /api/plots/<plotId>`. Lock conflicts refresh the plot status; countdowns use `lock_expires_at` and the HTTP `Date` header when available.

The Clients tab uses `GET /api/clients` for searchable, paginated client lists, `POST /api/clients` to add clients, and `PATCH /api/clients/<clientId>` to update client status and follow-up remarks. New clients require a valid 10-digit Indian mobile number; optional email addresses are validated. The add-client form searches and paginates properties through `GET /api/properties`, preserving selected properties as the search changes. Phone, WhatsApp, and email actions launch the matching device handler. Plot booking opens in its own modal and requires selecting an existing sales client from `/api/clients`; the buyer identity is shown read-only from the selected client record.

In development, auth requests log the method, endpoint, response status, and duration (or connection error) in the Expo/Metro terminal. Request bodies and credentials are not logged. Keep API calls out of presentation components as the backend grows, and do not treat local form validation as authentication.
# Nimran-app
