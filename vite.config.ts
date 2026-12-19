import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function offlineReader(): Plugin {
  let base = '/'
  return {
    name: 'offline-reader',
    apply: 'build',
    configResolved(config) { base = config.base },
    generateBundle(_, bundle) {
      const withBase = (path: string) => base + path.replace(/^\/+/, '')
      const files = ['', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
        ...Object.keys(bundle).filter(name => !name.endsWith('.map'))].map(withBase)
      const version = 'margin-' + Date.now()
      this.emitFile({
        type: 'asset', fileName: 'sw.js',
        source: `
const CACHE = ${JSON.stringify(version)};
const FILES = ${JSON.stringify([...new Set(files)])};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('margin-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request)));
});
`
      })
    }
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), offlineReader()],
  base: loadEnv(mode, '.', '').VITE_BASE_PATH || '/',
  build: { rollupOptions: { output: { assetFileNames: asset =>
    asset.names.includes('eng.traineddata.gz') ? 'assets/eng.traineddata.gz' : 'assets/[name]-[hash][extname]' } } },
}))
