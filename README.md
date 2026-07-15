# Personal Finance App

A fully **offline** personal finance manager built with **Expo / React Native** (Android-first, APK-installable). All data lives on-device in AsyncStorage — no account, no server, no internet required.

---

## Features

| Area | What you get |
|---|---|
| **Dashboard** | Monthly net balance hero card, income vs expense breakdown, payday countdown, daily budget tracker, upcoming bills, quick links |
| **Transactions** | Add income/expense with numpad, smart category picker, repeat options, full history |
| **Loans** | Track money given or taken, EMI schedules, payment tracking |
| **Budgets** | Monthly limits per category with live alerts |
| **Insights** | SVG bar charts and donut charts by category and month |
| **Calculator** | 5 modes — Basic (with history), EMI + amortization table, Savings goal, SIP (with stacked bar chart), Salary 50/30/20 |
| **Salary Profile** | Gross, deductions, take-home calculation, payday date |
| **Bills & Subscriptions** | CRUD bill reminders with urgency indicators, mark-paid, pause/resume |
| **Recurring Transactions** | Auto-run repeating income/expense entries |
| **App Lock** | PIN (hashed via expo-crypto + expo-secure-store) and biometric unlock |
| **Backup / Restore** | Full JSON export and import (expo-sharing + expo-document-picker) |
| **Themes** | Material You — System / Light / Dark / AMOLED + 8 accent swatches |
| **Currency** | Configurable (default ₹) |

---

## Tech Stack

- **Framework**: Expo SDK 54 + expo-router v6
- **Language**: TypeScript
- **Storage**: AsyncStorage (fully offline)
- **Charts**: react-native-svg
- **Fonts**: Inter (expo-google-fonts)
- **Security**: expo-local-authentication, expo-secure-store, expo-crypto
- **File I/O**: expo-file-system (legacy API), expo-sharing, expo-document-picker
- **Monorepo**: pnpm workspaces

---

## Repository Structure

```
personal-finance-app/
├── artifacts/
│   └── finance/          # Expo app (the main product)
│       ├── app/          # expo-router screens & tabs
│       ├── contexts/     # React context (DataContext, ThemeContext, etc.)
│       ├── lib/          # Storage helpers, calculations, types
│       ├── components/   # Shared UI components
│       └── assets/       # Icons, fonts
├── lib/                  # Shared TypeScript libraries (monorepo)
├── scripts/              # Utility scripts
└── pnpm-workspace.yaml
```

---

## Running in Development

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | 20+ |
| pnpm | 9+ |
| Expo CLI | bundled via pnpm |
| Expo Go app | Latest (Android / iOS) |

### Steps

```bash
# 1. Clone the repo
git clone https://github.com/EngrAbuHorairah/personal-finance-app.git
cd personal-finance-app

# 2. Install dependencies
pnpm install

# 3. Start the Expo dev server
pnpm --filter @workspace/finance run dev
```

Then scan the QR code in the terminal with **Expo Go** on your Android device.

---

## Building an APK (Android) Locally

This guide produces a standalone `.apk` you can install on any Android device without Expo Go.

### Prerequisites

| Tool | Notes |
|---|---|
| Node.js 20+ | https://nodejs.org |
| pnpm 9+ | `npm install -g pnpm` |
| Java JDK 17 | Required by Android build tools |
| Android SDK | Install via Android Studio or `sdkmanager` |
| `ANDROID_HOME` env var | Must point to your SDK directory |

#### Install Android Studio (recommended)

1. Download from https://developer.android.com/studio
2. Open SDK Manager → install **Android SDK Platform 34** and **Build Tools 34**
3. Set environment variables:

```bash
# macOS / Linux — add to ~/.bashrc or ~/.zshrc
export ANDROID_HOME=$HOME/Library/Android/sdk         # macOS
# export ANDROID_HOME=$HOME/Android/Sdk               # Linux
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
export PATH=$PATH:$ANDROID_HOME/build-tools/34.0.0
```

```powershell
# Windows (PowerShell)
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:PATH += ";$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\build-tools\34.0.0"
```

### Step 1 — Clone and install

```bash
git clone https://github.com/EngrAbuHorairah/personal-finance-app.git
cd personal-finance-app
pnpm install
```

### Step 2 — Generate the native Android project

```bash
cd artifacts/finance

# Create the android/ folder (only needed once)
pnpm exec expo prebuild --platform android --clean
```

This generates `artifacts/finance/android/` with a standard Gradle project.

### Step 3 — Build a debug APK

```bash
cd android
./gradlew assembleDebug       # macOS / Linux
# gradlew.bat assembleDebug   # Windows
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`

### Step 4 — Build a release APK (unsigned)

```bash
./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release-unsigned.apk`

> **Note:** For Play Store distribution you must sign the APK. For personal sideloading, the debug build is sufficient.

### Step 5 — Install on your device

Enable **USB debugging** on your Android phone, connect via USB, then:

```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

Or just copy the `.apk` file to your phone and open it from a file manager (enable "Install from unknown sources" in Settings → Security).

---

### Alternative: EAS Build (cloud, no local Android SDK needed)

If you don't want to set up the Android SDK locally, use **Expo Application Services**:

```bash
# Install EAS CLI
npm install -g eas-cli

# Log in to your Expo account (free)
eas login

cd artifacts/finance

# Configure EAS (first time only)
eas build:configure

# Build an APK in the cloud
eas build --platform android --profile preview
```

After a few minutes, EAS gives you a download link for the `.apk`.

Add a `preview` profile to `eas.json`:

```json
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

---

## Backup & Restore

The app can export and import all data (transactions, loans, budgets, salary, bills) as a single JSON file via **Settings → Export backup** and **Settings → Import backup**. This works as a migration path between devices.

---

## License

MIT — free to use, modify, and distribute.
