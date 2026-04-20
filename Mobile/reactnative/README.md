# SmartMart Mobile

React Native (Expo) app for the SmartMart supermarket platform. Talks to the
existing **MorganSmartMart** .NET backend (`../../backend/MorganSmartMart.sln`).

## Stack

- **Expo SDK 54** + React Native 0.81 + React 19
- **TypeScript** + **expo-router** (file-based routing under `app/`)
- **expo-secure-store** for JWT persistence
- **EAS Build** for cloud iOS / Android builds (no Xcode/Android Studio needed)

## First-time setup

```bash
npm install
cp .env.example .env
# Edit .env -- set EXPO_PUBLIC_API_URL to your dev machine's LAN IP
```

## Running on your phone (dev)

1. Install **Expo Go** from the Play Store / App Store.
2. Make sure your **phone and PC are on the same Wi-Fi network**.
3. Start the backend so it listens on the LAN -- edit
   `backend/src/MorganSmartMart.API/Properties/launchSettings.json` so
   `applicationUrl` is `http://0.0.0.0:5000` (not `localhost`).
4. Find your PC's LAN IP: run `ipconfig` and look for the IPv4 of your active
   Wi-Fi adapter (e.g. `192.168.1.42`).
5. Set `EXPO_PUBLIC_API_URL=http://192.168.1.42:5000/api` in `.env`.
6. Start the dev server:

   ```bash
   npm start
   ```

7. Scan the QR code from the terminal with Expo Go (Android) or the Camera
   app (iOS).

> **Why HTTP not HTTPS?** The .NET dev cert isn't trusted by your phone;
> easier to use plain HTTP on the LAN. Android cleartext is enabled in
> `app.json` (`usesCleartextTraffic: true`) -- do **not** ship that to prod.

## Folder layout

```
app/                  expo-router screens
  (tabs)/             tab navigator routes
  _layout.tsx         root stack layout
  modal.tsx           example modal route
lib/
  api.ts              fetch wrapper (auth header, base URL, error type)
  auth.ts             login / register / logout against /api/auth/*
  products.ts         product list / detail against /api/products
components/           shared UI components
hooks/                shared hooks
constants/            theme tokens
assets/               images, fonts
```

## Cloud builds (EAS)

```bash
# one-time: link to an Expo account
npx eas login
npx eas init

# Android APK you can sideload to your phone
npx eas build --platform android --profile preview

# iOS build runs on Apple's macOS workers in the cloud -- install on your
# iPhone via Expo Go (dev) or TestFlight (preview/production).
npx eas build --platform ios --profile preview
```

Build profiles in `eas.json`:

- `development` -- dev client, internal distribution
- `preview` -- internal QA build (APK on Android)
- `production` -- store-ready (AAB on Android)

## Backend reference

The backend exposes (all under `/api`):

- `POST /auth/login` -> `{ token, refreshToken, user, expiresAt }`
- `POST /auth/register` -> `{ message }`
- `GET  /products[?search=&page=&pageSize=]`
- `GET  /products/{id}`
- `POST /orders` (auth)
- ... plus categories, brands, customers, loyalty, etc.

JWT is presented as `Authorization: Bearer <token>` -- handled automatically
by `lib/api.ts` for every request unless `auth: false` is passed.
