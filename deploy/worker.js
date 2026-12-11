/**
 * Static asset Worker for the Workdock build.
 * The app is a single-page site: unknown paths fall back to index.html
 * (see "spa": true in deploy/manifest.json).
 */
export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request)

    // Serve index.html for a client-side route that has no file of its own.
    if (response.status === 404) {
      const url = new URL(request.url)
      if (url.pathname.includes('.')) return response
      return env.ASSETS.fetch(new URL('/', url))
    }

    return response
  },
}
