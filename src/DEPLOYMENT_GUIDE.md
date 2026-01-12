# Newsably Mobile App Deployment Guide

This guide will help you deploy your Newsably web app to the iOS App Store and Google Play Store using Capacitor.

## Prerequisites

Before you begin, make sure you have:

- **Node.js** (v16 or higher) and npm installed
- **Git** installed
- **Xcode** (for iOS development) - Mac only
- **Android Studio** (for Android development)
- **Apple Developer Account** ($99/year) for iOS App Store
- **Google Play Developer Account** ($25 one-time fee) for Play Store

## Step 1: Set Up Your Development Environment

### Install Capacitor CLI

```bash
npm install -g @capacitor/cli
```

### Install Capacitor Core and Platform Packages

In your project directory, run:

```bash
npm install @capacitor/core @capacitor/cli
npm install @capacitor/ios @capacitor/android
npm install @capacitor/splash-screen @capacitor/status-bar @capacitor/keyboard
```

## Step 2: Build Your Web App

Build your React app for production:

```bash
npm run build
```

This creates an optimized production build in the `dist` folder (configured in capacitor.config.ts).

## Step 3: Initialize Capacitor Platforms

### Add iOS Platform

```bash
npx cap add ios
```

This creates an `ios` folder with your Xcode project.

### Add Android Platform

```bash
npx cap add android
```

This creates an `android` folder with your Android Studio project.

## Step 4: Sync Your Web App with Native Projects

After building your web app, sync it with the native projects:

```bash
npx cap sync
```

Run this command every time you make changes to your web code or add new plugins.

## Step 5: iOS App Store Deployment

### Open in Xcode

```bash
npx cap open ios
```

### Configure Your iOS App

1. **Bundle Identifier**: In Xcode, select your project → General tab
   - Change bundle identifier from `com.newsably.app` to your own (e.g., `com.yourcompany.newsably`)

2. **App Icons**: 
   - Create app icons in required sizes (1024x1024 for App Store, plus various sizes for device)
   - Add them to `ios/App/App/Assets.xcassets/AppIcon.appiconset/`
   - Use tools like [appicon.co](https://appicon.co) to generate all sizes

3. **Splash Screen**:
   - Create splash screen images
   - Add to `ios/App/App/Assets.xcassets/Splash.imageset/`

4. **Signing**:
   - Select your team in Xcode under Signing & Capabilities
   - Enable "Automatically manage signing"
   - Or manually configure provisioning profiles

5. **App Info**:
   - Update `ios/App/App/Info.plist` with app name, version, permissions

### Build and Test

1. Select a simulator or connected device in Xcode
2. Click the Play button to build and run
3. Test all features thoroughly

### Submit to App Store

1. **Archive your app**: Product → Archive in Xcode
2. **Upload to App Store Connect**: 
   - Window → Organizer → Select your archive → Distribute App
   - Follow the wizard to upload
3. **Create App Store listing**:
   - Go to [App Store Connect](https://appstoreconnect.apple.com)
   - Add app information, screenshots, description
   - Submit for review

## Step 6: Google Play Store Deployment

### Open in Android Studio

```bash
npx cap open android
```

### Configure Your Android App

1. **Package Name**: In Android Studio
   - Open `android/app/build.gradle`
   - Change `applicationId` from `com.newsably.app` to your own

2. **App Icons**:
   - Create launcher icons in required sizes
   - Place in `android/app/src/main/res/mipmap-*` folders
   - Use [Android Asset Studio](https://romannurik.github.io/AndroidAssetStudio/icons-launcher.html)

3. **Splash Screen**:
   - Create splash images
   - Add to `android/app/src/main/res/drawable/splash.png`

4. **App Name and Version**:
   - Edit `android/app/src/main/res/values/strings.xml`
   - Update version in `android/app/build.gradle`

5. **Signing**:
   - Generate a keystore:
     ```bash
     keytool -genkey -v -keystore newsably-release-key.keystore -alias newsably -keyalg RSA -keysize 2048 -validity 10000
     ```
   - Create `android/keystore.properties`:
     ```
     storeFile=/path/to/newsably-release-key.keystore
     storePassword=YOUR_STORE_PASSWORD
     keyAlias=newsably
     keyPassword=YOUR_KEY_PASSWORD
     ```
   - Update `android/app/build.gradle` to use the keystore

### Build APK/AAB

1. **For testing (APK)**:
   - Build → Build Bundle(s) / APK(s) → Build APK(s)
   - Install on device for testing

2. **For Play Store (AAB)**:
   - Build → Generate Signed Bundle / APK
   - Select Android App Bundle
   - Follow wizard with your keystore credentials

### Submit to Google Play

1. **Create app in Play Console**:
   - Go to [Google Play Console](https://play.google.com/console)
   - Create new app

2. **Upload AAB**:
   - Create a release in Production (or Internal/Beta testing first)
   - Upload your AAB file

3. **Store Listing**:
   - Add app details, screenshots, description
   - Complete all required sections

4. **Submit for review**

## Step 7: App Updates

When you make changes to your app:

```bash
# 1. Make changes to your React code
# 2. Build the web app
npm run build

# 3. Sync with native projects
npx cap sync

# 4. Open and rebuild in Xcode/Android Studio
npx cap open ios
npx cap open android

# 5. Update version numbers
# iOS: Increment version in Xcode
# Android: Increment versionCode and versionName in build.gradle

# 6. Rebuild and resubmit to stores
```

## Troubleshooting

### Common Issues

**White screen on app launch**:
- Check that `webDir: 'dist'` in `capacitor.config.ts` matches your build output
- Run `npx cap sync` after building

**Plugins not working**:
- Make sure you've installed the plugin package
- Run `npx cap sync`
- Check plugin permissions in Info.plist (iOS) or AndroidManifest.xml (Android)

**Build errors**:
- Clean build folders: Xcode → Product → Clean Build Folder
- Android: Build → Clean Project, then Build → Rebuild Project
- Delete `node_modules` and reinstall: `npm install`

**iOS simulator issues**:
- Reset simulator: Device → Erase All Content and Settings

## Configuration Files Reference

### capacitor.config.ts
- Already created in your project
- Contains app ID, name, and plugin configurations

### App IDs
- **iOS**: Bundle Identifier (e.g., `com.newsably.app`)
- **Android**: Application ID (same format)
- Must be unique across all apps in the store
- Cannot be changed after first submission

### Version Numbers
- **iOS**: Version (user-facing) and Build number (increments with each upload)
- **Android**: versionName (user-facing) and versionCode (integer, increments with each upload)

## Resources

- [Capacitor Documentation](https://capacitorjs.com/docs)
- [iOS Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/ios)
- [Android Design Guidelines](https://developer.android.com/design)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play Policy](https://play.google.com/about/developer-content-policy/)

## Important Notes

- **Test thoroughly** on real devices before submitting
- **App review times**: iOS typically 1-3 days, Android typically 1-7 days
- **Rejections happen**: Common reasons include bugs, missing functionality, or guideline violations
- **Keep your signing keys safe**: Losing your Android keystore means you can't update your app
- **Privacy policies**: Both stores require privacy policies if you collect any user data
- **Newsably app**: Currently uses mock data, but if you add real user accounts or data collection, you'll need:
  - Privacy policy URL
  - Terms of service
  - Possibly permission declarations (location, contacts, etc.)

## Next Steps

1. Decide on your unique app ID (bundle identifier/application ID)
2. Create app icons (1024x1024 base image)
3. Write your app description and metadata
4. Take screenshots on various device sizes
5. Set up your developer accounts if you haven't already
6. Follow the steps above to build and submit!

Good luck with your launch! 🚀
