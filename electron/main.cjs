/**
 * Workdock desktop shell.
 *
 * The React app is loaded from a custom scheme, app://workdock. A custom
 * scheme gives IndexedDB one stable origin across restarts and updates, which
 * a file:// page cannot do. The app code, the data layer and the backup system
 * are the same files the website uses.
 */

const { app, BrowserWindow, Menu, net, protocol, screen, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const SCHEME = 'app'
const HOST = 'workdock'
const APP_ORIGIN = `${SCHEME}://${HOST}`
const START_URL = `${APP_ORIGIN}/index.html`
const DIST = path.join(__dirname, '..', 'dist')
const APP_ID = 'com.workdock.app'

// Chromium treats only privileged schemes as secure origins, and IndexedDB
// needs a secure, standard origin.
protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
])

const stateFile = () => path.join(app.getPath('userData'), 'window-state.json')

// A short self-check: load the page, open the database, print the result, quit.
const SMOKE = process.env.WORKDOCK_SMOKE === '1'

function readWindowState() {
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile(), 'utf8'))
    if (!raw || typeof raw !== 'object') return null
    const numbers = ['x', 'y', 'width', 'height'].every((key) => typeof raw[key] === 'number')
    return numbers ? raw : null
  } catch {
    return null
  }
}

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return
  const bounds = win.getNormalBounds()
  try {
    fs.mkdirSync(path.dirname(stateFile()), { recursive: true })
    fs.writeFileSync(
      stateFile(),
      JSON.stringify({ ...bounds, maximized: win.isMaximized() }, null, 2),
      'utf8',
    )
  } catch (error) {
    console.warn('Could not save the window size', error)
  }
}

/** A saved position is only used when it still lands on a connected screen. */
function isOnScreen(bounds) {
  return screen.getAllDisplays().some(({ workArea }) => {
    const wide = Math.min(bounds.x + bounds.width, workArea.x + workArea.width) - Math.max(bounds.x, workArea.x)
    const tall = Math.min(bounds.y + bounds.height, workArea.y + workArea.height) - Math.max(bounds.y, workArea.y)
    return wide >= 200 && tall >= 120
  })
}

function fileForPath(pathname) {
  const clean = decodeURIComponent(pathname)
  const file = path.normalize(path.join(DIST, clean))
  const inside = file === DIST || file.startsWith(DIST + path.sep)
  return inside ? file : null
}

/** Files come from dist. An unknown path without a file type is a page route. */
async function serveApp(request) {
  const url = new URL(request.url)
  const pathname = url.pathname === '/' ? '/index.html' : url.pathname
  const file = fileForPath(pathname)

  if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
    return net.fetch(pathToFileURL(file).toString())
  }

  if (path.extname(pathname)) {
    return new Response('Not found', { status: 404 })
  }

  return net.fetch(pathToFileURL(path.join(DIST, 'index.html')).toString())
}

function createWindow() {
  const saved = readWindowState()
  const useSaved = saved && isOnScreen(saved)

  const win = new BrowserWindow({
    width: useSaved ? saved.width : 1280,
    height: useSaved ? saved.height : 820,
    x: useSaved ? saved.x : undefined,
    y: useSaved ? saved.y : undefined,
    minWidth: 820,
    minHeight: 560,
    show: false,
    title: 'Workdock',
    backgroundColor: '#101216',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  })

  Menu.setApplicationMenu(null)

  win.once('ready-to-show', () => {
    if (useSaved && saved.maximized) win.maximize()
    if (!SMOKE) win.show()
  })

  win.on('close', () => saveWindowState(win))

  // Stay inside the app. A web link opens in the default browser.
  win.webContents.on('will-navigate', (event, target) => {
    if (!target.startsWith(`${APP_ORIGIN}/`)) event.preventDefault()
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) void shell.openExternal(url)
    return { action: 'deny' }
  })

  win.webContents.on('render-process-gone', (_event, details) => {
    console.error('The window process stopped', details)
  })

  void win.loadURL(START_URL)

  if (SMOKE) {
    win.webContents.once('did-finish-load', async () => {
      try {
        const result = await win.webContents.executeJavaScript(`
          new Promise((resolve) => {
            let tries = 0
            const check = () => {
              indexedDB.databases().then((dbs) => {
                if (dbs.some((db) => db.name === 'workdock') || tries++ > 40) {
                  const open = indexedDB.open('workdock')
                  open.onerror = () => resolve({ origin: location.origin, title: document.title, error: 'indexedDB' })
                  open.onsuccess = () => {
                    const names = [...open.result.objectStoreNames]
                    open.result.close()
                    resolve({
                      origin: location.origin,
                      title: document.title,
                      bridge: window.workdock === undefined ? 'missing' : 'ok',
                      stores: names,
                      mounted: document.querySelectorAll('#root *').length > 0,
                    })
                  }
                  return
                }
                setTimeout(check, 100)
              })
            }
            check()
          })
        `)
        console.log('SMOKE ' + JSON.stringify(result))
      } catch (error) {
        console.log('SMOKE ' + JSON.stringify({ error: String(error) }))
      }
      app.exit(0)
    })
  }

  return win
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.setAppUserModelId(APP_ID)

  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows()
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })

  app.whenReady().then(() => {
    protocol.handle(SCHEME, serveApp)
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    app.quit()
  })
}
