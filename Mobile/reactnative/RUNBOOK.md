# Run SmartMart Mobile on your Windows dev machine

You have three ways to see the app. Pick whichever matches what you have
installed.

---

## Step 1 (always required) — start the backend

The mobile app talks to the .NET API. Start it first.

```powershell
cd c:\Users\lkart\OneDrive\Documents\Claude\Projects\SuperMarketApplication\backend
dotnet run --project src/MorganSmartMart.API
```

The API will listen on:

- `http://0.0.0.0:5000` (HTTP) — what the mobile app uses
- `https://0.0.0.0:5001` (HTTPS) — for the web frontend

> Already updated `Properties/launchSettings.json` so it binds to all
> network interfaces. The first run may pop a Windows Firewall prompt —
> click **Allow access** for both Private and Public networks (otherwise
> the phone can't reach it).

Verify from your PC: open `http://localhost:5000/api/warehouses/default`
in your browser. You should see JSON for the default warehouse.

---

## Step 2 — start the mobile app

In a second terminal:

```powershell
cd c:\Users\lkart\OneDrive\Documents\Claude\Projects\SuperMarketApplication\Mobile\reactnative
npm start
```

A QR code appears. Now pick **one** way to view it.

### Option A — Real Android phone (recommended, true mobile feel)

Already configured: `.env` points to `http://192.168.1.4:5000/api`
(your dev machine's LAN IP).

1. Install **Expo Go** from the Play Store on your Android phone.
2. Make sure your **phone is on the same Wi-Fi network as this PC**.
3. Open Expo Go and **scan the QR code** from the `npm start` terminal.

If the app loads but can't reach the API:

- **Windows Firewall** is the most common cause. Run this in an
  Administrator PowerShell to open port 5000:

  ```powershell
  New-NetFirewallRule -DisplayName "SmartMart API 5000" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Allow
  ```

- Verify from the phone: open `http://192.168.1.4:5000/api/warehouses/default`
  in the phone's browser. You should see JSON.

### Option B — Web preview in your browser (fastest, but not "real" mobile)

In the `npm start` terminal, press **`w`**. The app opens at
`http://localhost:8081` in your default browser. Resize the window narrow
to simulate a phone.

> Caveat: a few RN-only behaviours (haptics, native splash) won't match
> exactly, but auth, browse, cart and checkout all work the same.

### Option C — Android emulator (heaviest setup)

Requires Android Studio + an emulator AVD installed (~5 GB). Once
installed and booted, press **`a`** in the `npm start` terminal. Skip
this unless you specifically want it.

---

## What you should see

1. App opens to **Sign in**.
2. Tap **Create an account** → register with name + email + password.
3. You're redirected into **Shop**, with the product grid loaded.
4. Search filters the list as you type.
5. Tap a product → detail page → **Add to cart**.
6. Tap the **Cart** tab (badge shows item count).
7. Tap **Checkout** → pick payment method → **Place order**.
8. **Order confirmation** screen with order number.

---

## If something's wrong

| Symptom | Likely cause |
|---|---|
| QR scan never connects | Phone not on same Wi-Fi as PC |
| App loads but Sign in shows "Sign-in failed" | Backend not running, or firewall blocks port 5000 |
| All products empty / "Could not load" | Same — API unreachable |
| Login works but app forgets you on restart | (Already fixed) — user is now persisted locally |
| Checkout says "Could not place order" | Backend logged the actual error — check the dotnet console |

Open the dotnet console window — it logs every API request, so you can
see exactly what the phone hit and what came back.
