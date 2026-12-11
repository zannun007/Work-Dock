import { Capacitor } from '@capacitor/core'

/** True inside the Android app. The website and the Windows app return false. */
export const isAndroid = Capacitor.getPlatform() === 'android'

/** True inside any native shell (Android today). */
export const isNative = Capacitor.isNativePlatform()
