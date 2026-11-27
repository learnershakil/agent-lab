# Agents Lab — Multi-Profile Agent Browser

**Genuinely isolated multi-account mobile browser for Android and iOS.**

---

## 1. Overview & Architecture

**Agents Lab** lets you create and run multiple independent, isolated AI agent browser profiles on a single mobile device.

Each agent profile receives a hardware/OS-partitioned native storage container containing its own:
- HTTP / HTTPS cookies & authentication tokens
- `localStorage`, `sessionStorage`, and `IndexedDB`
- Cache storage & service workers

Logging into an account inside **Agent 1** never exposes or shares session state with **Agent 2** or any other profile.

### Native Isolation Strategy
- **Android ([`MultiProfileManager.kt`](modules/multi-profile-webview/android/src/main/java/expo/modules/multiprofilewebview/MultiProfileManager.kt) & [`MultiProfileWebviewView.kt`](modules/multi-profile-webview/android/src/main/java/expo/modules/multiprofilewebview/MultiProfileWebviewView.kt)):** Powered by AndroidX WebKit (`ProfileStore.getInstance()` + `WebViewCompat.setProfile`) under runtime `WebViewFeature.MULTI_PROFILE` detection. The profile is bound strictly prior to initial URL loading.
- **iOS ([`MultiProfileWebviewView.swift`](modules/multi-profile-webview/ios/MultiProfileWebviewView.swift)):** Powered by persistent partitioned `WKWebsiteDataStore(forIdentifier: UUID)` instances.
- **Local Persistence ([`src/services/storage.ts`](src/services/storage.ts)):** Embedded `expo-sqlite` database (`agents_lab.db`) storing `agent_profiles` (`id`, `name`, `short_description`, `avatar_uri`, `native_storage_id`, timestamps) and `app_settings` (`defaultUrl`, `appIconUri`, `strictSandbox`).

---

## 2. Key Features

- **Burnt-Orange & Obsidian UI:** Gradient hero header and high-contrast dark surfaces inspired by modern fintech cards. Launches directly into the dashboard with no splash screen delay.
- **Gallery Avatars & Short Descriptions:** Pick custom square avatars from the device gallery (persisted in app document storage via `expo-file-system`) and optionally add a crisp short role description when creating or editing an agent.
- **Zero-Clutter Profile Cards:** Tap any card to open its isolated browser session. Press and hold for **3 seconds** (with animated fill & haptic pulses) to open the profile management sheet (**Edit Profile**, **Clear Browser Data**, **Delete Profile**).
- **Hidden Global Settings (3-Second Hold on Header):** Press and hold **Agents Lab** in the dashboard header for **3 seconds** to open the **Agents Lab Settings** bottom sheet where you can configure:
  - **Default Agent URL** (defaults to `https://muse.ai`, or set presets/custom URLs like `chatgpt.com`, `claude.ai`, etc.)
  - **App Icon** (select an image from gallery or reset to the default icon)
  - **Strict agent sandbox** toggle (restricts top-level navigation to your configured target host + verified OAuth identity providers, or allow open browsing)
  - **Clear All Sessions** across all agents at once

---

## 3. Security Policy (`Strict agent sandbox`)

When **Strict agent sandbox** is enabled:
1. Top-level main-frame navigations are permitted only for the configured Target Agent URL host, `muse.ai` domains, and verified OAuth identity providers (Google, Apple, GitHub, Microsoft, Meta/Facebook, Instagram).
2. Embedded subframes and legitimate HTTPS subresources (`!isForMainFrame`) are permitted so embedded widgets load properly.
3. Unrelated external top-level sites are blocked at the native WebView delegate layer with an in-app warning banner.

---

## 4. Development & Build Commands

### Prerequisites
- Node.js >= 20, Bun >= 1.2
- Android SDK + OpenJDK 17 (Android builds)
- Xcode 15+ / iOS 17+ SDK (iOS builds, macOS only)

### Test, Typecheck & Lint
```bash
npm test
npx tsc --noEmit
npx expo lint
```

### Build Release Android APK
```bash
cd android
./gradlew assembleRelease
```
Output APK: `android/app/build/outputs/apk/release/app-release.apk`

### Build Debug Android APK / Run
```bash
npx expo run:android
```
