# LAST RIDE: Beyond the Horizon

A 2D side-scrolling motorcycle adventure racing game built with **Phaser 3**, **JavaScript ES Modules**, **Vite**, **PWA**, and **Capacitor** support.

> *"The road doesn't end where the map ends. Find me beyond the horizon."*

## Features

- **5 Hand-Crafted Chapters (15 Stages)**:
  1. **Silent Valley** — Pine forests, waterfalls, wooden bridges, and valley rival **Vance**.
  2. **Burning Sands** — Red canyon dunes, abandoned gas stations, sandstorms, and rival **Mara**.
  3. **Neon District** — Rain-slicked elevated expressways, thunderstorms, and rival **Kiro**.
  4. **Frozen Pass** — Snowy alpine switchbacks, reduced grip, and veteran **Rourke**.
  5. **Beyond the Horizon** — Golden ocean cliffs, coastal lighthouse, and Championship Boss **Elena**.
- **2-Wheel Motorcycle Physics & Stunt Combos**: Real wheelies, front/backflips, air-time tracking, near-misses, perfect landings, slow-motion peaks, and 1X–8X multipliers.
- **Dynamic Weather System**: Clear Skies, Heavy Rain, Thunderstorms, Mountain Fog, Heavy Snowfall, and Desert Sandstorms affecting lighting, reflections, splashes, grip, and braking distance.
- **Interactive Garage Workshop**: 3 Motorcycle Models, 6 Paint Colors, 4 Wheel Styles, 4 Exhausts, 4 Headlights, and 6 Performance Upgrades persisted in `localStorage`.
- **Endless Highway & Rest Stops**: Procedural infinite tracks, campfire rest stops, collectible photographs, and story diary entries.
- **Mobile-First UI & PWA**: Multi-touch controls (with customizable layout, scale, and opacity), landscape guidance, safe-area support, Service Worker offline caching, and installable web app manifest.

## Commands

### Development Server
```bash
npm install
npm run dev
```

### Production Web Build
```bash
npm run build
```

### Mobile PWA Testing (Production Preview)
```bash
npm run build
npm run preview
```
Then open `http://127.0.0.1:4173/Last-Ride/` (or expose via HTTPS on a mobile browser to test PWA install & offline mode).

### Android Project Generation (Capacitor)
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npm run cap:sync
```

### Android APK Generation
After generating the Android project and installing Android Studio / Android SDK:
```bash
cd android
./gradlew assembleDebug
```
The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

## GitHub Pages Deployment
- Repository: `https://github.com/anshityavatkar07-ui/Last-Ride`
- Expected Live URL: `https://anshityavatkar07-ui.github.io/Last-Ride/`
- Automated via `.github/workflows/deploy.yml` on pushes to `main`.
