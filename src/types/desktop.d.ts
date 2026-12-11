/** Set by electron/preload.cjs. Missing in a normal browser. */
export {}

declare global {
  interface Window {
    workdock?: {
      desktop: boolean
      platform: string
      electron: string
    }
  }
}
