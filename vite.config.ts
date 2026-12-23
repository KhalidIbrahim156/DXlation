import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data:",
  "connect-src 'self' blob: data: https://generativelanguage.googleapis.com https://api.anthropic.com https://api.groq.com http://127.0.0.1:11434",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

function offlineReader(): Plugin {
  let base = '/'
  return {
    name: 'offline-reader',
    apply: 'build',
    configResolved(config) { base = config.base },
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: PRODUCTION_CSP }, injectTo: 'head-prepend' }]
    },
    generateBundle(_, bundle) {
      const withBase = (path: string) => base + path.replace(/^\/+/, '')
      const files = ['', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'dxlation-logo.png', 'dxlation-wordmark.png',
        ...Object.keys(bundle).filter(name => !name.endsWith('.map'))].map(withBase)
      const indexUrl = withBase('index.html')
      const version = 'margin-' + Date.now()
      this.emitFile({
        type: 'asset', fileName: 'sw.js',
        source: `
const CACHE = ${JSON.stringify(version)};
const INDEX = ${JSON.stringify(indexUrl)};
const FILES = ${JSON.stringify([...new Set(files)])};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('margin-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request).then(hit => hit || caches.match(INDEX))));
    return;
  }
  event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request)));
});
`
      })
    }
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), offlineReader()],
  envDir: mode === 'android' ? false : undefined,
  envPrefix: mode === 'android' ? [] : 'VITE_',
  base: mode === 'android' ? '/' : loadEnv(mode, '.', '').VITE_BASE_PATH || '/',
  build: { rollupOptions: { output: { assetFileNames: asset =>
    asset.names.includes('eng.traineddata.gz') ? 'assets/eng.traineddata.gz' : 'assets/[name]-[hash][extname]' } } },
}))
