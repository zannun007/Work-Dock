import { AppPage } from '@/pages/app'
import { AppStoreProvider } from '@/state/app-store'

/** Workdock: one screen with a project sidebar, the task list and settings. */
export function App() {
  return (
    <AppStoreProvider>
      <AppPage />
    </AppStoreProvider>
  )
}
