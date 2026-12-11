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
    StatusBar: {
      // The WebView sits below the status bar, so the top bar is never covered.
      overlaysWebView: false,
      style: 'DEFAULT',
      backgroundColor: '#f6f7f9',
    },
  },
}

export default config
