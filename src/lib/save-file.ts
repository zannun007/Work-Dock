import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

/**
 * Save a text file (the JSON backup). The website and the Windows app download
 * the file. Android has no download folder in the WebView, so the app writes
 * the file to its cache and opens the system sheet, where the user picks where
 * to keep it or which app to send it to.
 */
export async function saveTextFile(name: string, text: string): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') {
    downloadInBrowser(name, text)
    return
  }

  const file = await Filesystem.writeFile({
    path: name,
    data: text,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  })

  try {
    await Share.share({
      title: name,
      url: file.uri,
      dialogTitle: 'Save or send your backup',
    })
  } catch {
    // A dismissed sheet is not an error. The file stays in the app cache, and
    // the next export writes it again.
  }
}

function downloadInBrowser(name: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
