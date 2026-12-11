import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Android shell. The app loads the same Vite build as the website and the
 * Windows app, on a fixed `https://localhost` origin. The origin never changes,
 * so IndexedDB keeps the data across restarts and updates. No file:// is used.
 */
const config: CapacitorConfig = {
  appId: 'com.workdock.app',
  appName: 'Workdock',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    hostname: 'localhost',
  },
  android: {
    buildOptions: {
      releaseType: 'APK',
    },
    // Android 15 and newer draw the app behind the status bar and the gesture
    // bar. "auto" keeps the page inside the safe area on those versions.
    adjustMarginsForEdgeToEdge: 'auto',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 500,
      launchAutoHide: true,
      backgroundColor: '#101216',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
  },
}

export default config
