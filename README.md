# Agents Lab — Multi-Profile Muse.ai Mobile Browser

<p align="center">
  <strong>Genuinely isolated multi-account Muse.ai browser for Android and iOS.</strong>
</p>

---

## 1. Overview & Architecture

**Agents Lab** is a specialized mobile browser application engineered to run multiple independent, isolated [Muse.ai](https://muse.ai) login profiles on a single mobile device.

Unlike naive implementations that share cookies, Web Storage, and cache across multiple WebView instances, Agents Lab integrates directly into platform-native web rendering engines to provide hardware-level process and sandbox storage partition:

- **Android:** Powered by AndroidX WebKit (`androidx.webkit:webkit:1.12.1`) utilizing `ProfileStore` and `WebViewCompat.setProfile` under the runtime `WebViewFeature.MULTI_PROFILE` feature flag.
- **iOS:** Powered by Apple WebKit using partitioned persistent `WKWebsiteDataStore(forIdentifier: UUID)` instances.

Each agent profile created within Agents Lab receives a dedicated, non-overlapping storage partition containing its own:
- HTTP / HTTPS Cookies & Session Tokens
- LocalStorage & SessionStorage
- IndexedDB databases
- Cache Storage & Service Workers
- WebKit Permissions & Site-specific preferences

Logging into Muse.ai in **Agent 1** has zero visibility or state bleed into **Agent 2**, **Agent 3**, or any other profile.

---

## 2. Technical Implementation

### 2.1 Native Android Architecture (`ProfileStore`)
Located at [`modules/multi-profile-webview/android`](modules/multi-profile-webview/android):
- **`MultiProfileManager.kt`**:
  - Runtime verification of `WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)`.
  - Accesses `ProfileStore.getInstance()` to retrieve or construct isolated `Profile` handles based on sanitized profile identifiers (`profile_${uuid}`).
  - Provides native destruction routines (`profileStore.deleteProfile(...)`) to completely purge profile data directories on disk when a profile is deleted.
  - Implements targeted cookie, cache, and web storage purging for profile resets.
- **`MultiProfileWebviewView.kt`**:
  - Encapsulates the native `android.webkit.WebView`.
  - Critical invariant: Injects `WebViewCompat.setProfile(webView, sanitizedProfileId)` **prior** to initiating any network fetch or loading `https://muse.ai`.
  - Custom `WebViewClient` intercepts URL requests in `shouldOverrideUrlLoading` and enforces domain restrictions.
  - Custom `WebChromeClient` delivers real-time progress callbacks to the React Native UI.
- **`MultiProfileWebviewModule.kt`**:
  - Exposes imperative methods (`isMultiProfileSupported`, `getWebViewInfo`, `deleteNativeProfile`, `clearProfileData`, `reload`, `goBack`, `canGoBack`) to JavaScript via the Expo Modules API.

### 2.2 Native iOS Architecture (`WKWebsiteDataStore`)
Located at [`modules/multi-profile-webview/ios`](modules/multi-profile-webview/ios):
- **`MultiProfileWebviewView.swift`**:
  - Obtains a persistent data store via `WKWebsiteDataStore(forIdentifier: profileUUID)`.
  - Configures `WKWebViewConfiguration.websiteDataStore` with the profile's dedicated store.
  - Implements `WKNavigationDelegate` enforcing strict domain whitelist checks before `decisionHandler(.allow)` is returned.
- **`MultiProfileWebviewModule.swift`**:
  - Implements `WKWebsiteDataStore.remove(forIdentifier:)` to permanently delete profile data stores from the iOS filesystem.
  - Supports granular data record purging (cookies, local storage, indexed DB).

### 2.3 Metadata Persistence (`expo-sqlite`)
Located at [`src/services/storage.ts`](src/services/storage.ts):
- Embedded SQLite database `agents_lab.db`.
- Schema:
  ```sql
  CREATE TABLE IF NOT EXISTS agent_profiles (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    nativeStorageId TEXT UNIQUE NOT NULL,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL,
    lastOpenedAt INTEGER NOT NULL
  );
  ```
- Profiles maintain a stable, permanent internal UUID and `nativeStorageId`.
- Renaming a profile only modifies the `name` and `updatedAt` columns in SQLite; it never alters `nativeStorageId`, ensuring the active Muse.ai session remains 100% intact.

---

## 3. Security Model & Navigation Controls

Agents Lab is deliberately restricted to Muse.ai workflows:

1. **Permitted Root Domains:**
   - `muse.ai`
   - `*.muse.ai` (all subdomains)
2. **Permitted Authentication Providers:**
   - `accounts.google.com` (Google OAuth)
   - `appleid.apple.com` (Apple Sign-In)
   - `github.com` (GitHub OAuth)
   - `login.microsoftonline.com` (Microsoft SSO)
3. **Blocked Navigation:**
   - All unrelated external websites, trackers, ads, and phishing destinations are strictly blocked at the native engine level (`shouldOverrideUrlLoading` on Android / `decidePolicyForNavigationAction` on iOS).
   - An on-screen security banner alerts the user if an unauthorized navigation attempt is intercepted.
   - Popups and `target="_blank"` windows are forced to remain within the isolated container.
   - No credential logging, external telemetry, or credential harvesting scripts are present.

---

## 4. UI/UX & Interaction Design

- **Obsidian AI Palette:** Designed with modern deep space aesthetics (`#090D16` Background, `#111827` Cards, `#38BDF8` Primary Sky Blue, `#10B981` Emerald, `#EF4444` Rose).
- **Profile Dashboard:**
  - Header with "Agents Lab" typography, active profile count badge, and a real-time native isolation engine status pill.
  - Dynamic avatar badges generated with deterministic colors based on profile name.
  - Last-active timestamp formatted in human-readable time (e.g. "Just now", "5m ago", "Yesterday").
- **3-Second Long-Press Gesture:**
  - Pressing and holding any profile card triggers a continuous 3-second animated progress bar fill along the top of the card.
  - Delivers tactile haptic pulses (`Haptics.impactAsync`) on start, progress milestones, and completion.
  - Automatically opens the **Profile Management Sheet** upon completion.
  - Releasing before 3 seconds smoothly resets the progress bar without side effects.
  - Accessible fallback: Each card features a 3-dot overflow button (`⋮`) for immediate menu access.
- **Profile Management Sheet:**
  - Displays internal Profile UUID and Native Storage Partition Key.
  - **Rename:** In-place display name editing with validation. Preserves UUID and session.
  - **Clear Data:** Destructive reset of cookies, Web Storage, and cache for that profile. Clears login state while keeping the profile entry and UUID intact.
  - **Delete Profile:** Permanent destructive purge. Purges the native profile store, cleans cache, and removes the SQLite record.
- **Dedicated Muse.ai Browser Screen:**
  - Header bar with back navigation arrow, profile display name, and reload button.
  - Expandable session inspector showing the active profile ID, native storage partition, and domain policy status.
  - Animated page load progress bar.
  - Hardware back button handling on Android: Navigates back through Muse.ai browsing history first; returns to the profile dashboard when history is exhausted.
  - Pressing back preserves the profile's login session and cached assets—never logs the user out.

---

## 5. Compatibility Matrix

| Platform | Minimum OS | Recommended OS | Requirement / Notes |
| :--- | :--- | :--- | :--- |
| **Android** | Android 8.0 (API 26) | Android 10+ (API 29+) | Requires **Android System WebView** version 106+ supporting `WebViewFeature.MULTI_PROFILE`. Built-in runtime detection verifies this on app start. If unsupported, a prominent alert provides a direct link to update Android System WebView via the Google Play Store. |
| **iOS** | iOS 17.0+ | iOS 17.4+ | Requires `WKWebsiteDataStore(forIdentifier:)` support for persistent named data stores. |

---

## 6. Getting Started & Development

### Prerequisites
- Node.js >= 20.x
- Bun >= 1.2 or npm / npx
- Android Studio with Android SDK 34 / 35 (for Android builds)
- Xcode 15+ with iOS 17+ SDK (for iOS builds, macOS only)
- OpenJDK 17

### Installation
```bash
# Clone the repository
cd agents-lab

# Install dependencies
npm install
```

### Verification & Automated Testing
```bash
# Run unit test suite (13 passing tests)
npm test

# Run TypeScript typecheck
npx tsc --noEmit

# Run ESLint validation
npx expo lint
```

### Running on Device / Emulator

#### Android
```bash
# Run on connected device or running emulator
npx expo run:android

# Or assemble debug APK directly via Gradle
cd android
./gradlew assembleDebug
```
The compiled APK will be located at:
`android/app/build/outputs/apk/debug/app-debug.apk`

#### iOS (macOS only)
```bash
npx expo run:ios
```

---

## 7. Manual Acceptance Criteria Testing Guide

Follow these step-by-step instructions to verify all 10 core acceptance criteria:

1. **Create Two Profiles:**
   - Tap the `+` button in the top right.
   - Enter name `Agent Alpha` and tap **Create & Open**.
   - Tap the back arrow to return to the dashboard.
   - Tap `+` again, enter name `Agent Beta`, and tap **Create & Open**.
   - Tap back. Both cards now appear on the dashboard.

2. **Authenticate Profile A:**
   - Tap `Agent Alpha`. Muse.ai loads.
   - Log into Muse.ai using Account A credentials.
   - Confirm Account A dashboard is visible.

3. **Return to Dashboard:**
   - Tap the top-left `<` back button.
   - Confirm you are returned to the Agents Lab dashboard.

4. **Verify Profile B Isolation:**
   - Tap `Agent Beta`. Muse.ai loads.
   - **Verification:** Muse.ai shows the logged-out state (Login/Sign-up buttons visible). Account A's session is not present.
   - Log into Muse.ai using Account B credentials.

5. **Verify Cross-Session Persistence:**
   - Tap back to return to the dashboard.
   - Tap `Agent Alpha`.
   - **Verification:** `Agent Alpha` is still actively logged into Account A without re-authenticating.
   - Tap back, tap `Agent Beta`.
   - **Verification:** `Agent Beta` is still actively logged into Account B.

6. **App Relaunch Persistence:**
   - Force-close Agents Lab from the Android/iOS task switcher.
   - Relaunch Agents Lab.
   - Open `Agent Alpha` &rarr; Account A is still logged in.
   - Open `Agent Beta` &rarr; Account B is still logged in.

7. **Rename Profile Verification:**
   - On the dashboard, long-press `Agent Alpha` for 3 seconds (or tap the 3-dot menu).
   - Tap **Rename Profile**, change the name to `Agent Alpha Prime`, and tap **Save Name**.
   - Open `Agent Alpha Prime`.
   - **Verification:** Account A session remains 100% logged in.

8. **Clear Profile Data Verification:**
   - Long-press `Agent Alpha Prime` for 3 seconds.
   - Tap **Clear Stored Data** and confirm.
   - Open `Agent Alpha Prime`.
   - **Verification:** Muse.ai is now in the logged-out state.
   - Return to dashboard and open `Agent Beta`.
   - **Verification:** `Agent Beta` remains logged in as Account B (zero cross-contamination).

9. **Delete Profile Verification:**
   - Long-press `Agent Beta` for 3 seconds.
   - Tap **Delete Profile** and confirm deletion.
   - **Verification:** `Agent Beta` is removed from the dashboard and its native storage is destroyed. `Agent Alpha Prime` remains operational.

10. **Domain Whitelist Restriction:**
    - Open any active profile.
    - Attempt to click an external link pointing outside `muse.ai` (e.g. non-auth third-party site).
    - **Verification:** The navigation is immediately blocked at the native layer, and the warning banner is surfaced.

---

## 8. License & Credits

Built for **Agents Lab** by Google Antigravity.
All rights reserved.
