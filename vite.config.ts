import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

function readBase64DataUri(filePath: string, mime: string): string {
  if (!fs.existsSync(filePath)) return '';
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

const rootDir = import.meta.dirname;

export default defineConfig(() => {
  return {
   // root: rootDir,/
    publicDir: path.resolve(rootDir, 'public'),
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'package-five-flat-files',
        apply: 'build' as const,
        closeBundle(error?: Error): void {
          if (error) return;

          const distDir = path.resolve(rootDir, 'dist');
          const publicDir = path.resolve(rootDir, 'public');
          const assetsDir = path.resolve(distDir, 'assets');
          const htmlPath = path.resolve(distDir, 'index.html');

          if (!fs.existsSync(distDir) || !fs.existsSync(htmlPath)) return;

          // 1. Move bundled JS file from dist/assets/*.js to dist/app.js and inline CSS
          let jsFileName = '';
          let cssContent = '';
          if (fs.existsSync(assetsDir)) {
            const entries = fs.readdirSync(assetsDir);
            for (const entry of entries) {
              const full = path.join(assetsDir, entry);
              if (entry === 'aistudio') {
                fs.rmSync(full, { recursive: true, force: true });
              } else if (entry.endsWith('.js') && !jsFileName) {
                jsFileName = entry;
                fs.renameSync(full, path.resolve(distDir, 'app.js'));
              } else if (entry.endsWith('.css')) {
                cssContent += fs.readFileSync(full, 'utf8');
                fs.rmSync(full, { force: true });
              }
            }
            if (fs.existsSync(assetsDir) && fs.readdirSync(assetsDir).length === 0) {
              fs.rmSync(assetsDir, { recursive: true, force: true });
            }
          }

          // 2. Transform dist/index.html: inline CSS, inline icons, link manifest & /app.js
          let html = fs.readFileSync(htmlPath, 'utf8');
          const svgUri = readBase64DataUri(path.join(publicDir, 'icon.svg'), 'image/svg+xml');
          const appleUri = readBase64DataUri(path.join(publicDir, 'apple-touch-icon.png'), 'image/png');

          if (appleUri) {
            html = html.replace(/href="\/apple-touch-icon\.png"/g, `href="${appleUri}"`);
          }
          if (svgUri) {
            html = html.replace(/href="\/icon\.svg"/g, `href="${svgUri}"`);
          }
          if (jsFileName) {
            const escapedJsName = jsFileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            html = html.replace(new RegExp(`/assets/${escapedJsName}`, 'g'), '/app.js');
          }
          html = html.replace(/<link[^>]+rel="stylesheet"[^>]*>/gi, '');
          const headAdditions = [
            '<link rel="manifest" href="/manifest.webmanifest" />',
            cssContent ? `<style>${cssContent}</style>` : '',
          ]
            .filter(Boolean)
            .join('\n    ');
          html = html.replace('</head>', `    ${headAdditions}\n  </head>`);
          fs.writeFileSync(htmlPath, html, 'utf8');

          // 3. Generate lean dist/manifest.webmanifest with embedded 192px PNG & SVG icons
          const pwa192 = readBase64DataUri(path.join(publicDir, 'pwa-192x192.png'), 'image/png');

          const manifest = {
            id: '/',
            name: 'Hadi Assistant',
            short_name: 'Hadi',
            description: 'দ্রুতগতির মোবাইল-ফার্স্ট পার্সোনাল অ্যাসিস্ট্যান্ট, হাদি হিসাব, ফারায়েজ ও স্মার্ট টুলস।',
            theme_color: '#07111a',
            background_color: '#07111a',
            display: 'standalone',
            start_url: '/',
            scope: '/',
            icons: [
              pwa192 ? { src: pwa192, sizes: '192x192', type: 'image/png', purpose: 'any' } : null,
              svgUri ? { src: svgUri, sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' } : null,
            ].filter(Boolean),
          };
          fs.writeFileSync(path.resolve(distDir, 'manifest.webmanifest'), JSON.stringify(manifest), 'utf8');

          // 4. Write strict network-first sw.js with build-unique cache key so updates never stay stuck on old app.js
          const cacheVersion = `hadi-assistant-${Date.now()}`;
          const swCode = `const CACHE='${cacheVersion}';
const SHELL=['/','/index.html','/app.js','/manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(SHELL.map(u=>fetch(u,{cache:'no-store'}).then(r=>r&&r.ok?c.put(u,r):null)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(()=>self.clients.matchAll({type:'window'}).then(cs=>cs.forEach(cl=>cl.postMessage({type:'SW_UPDATED'})))));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  if(u.pathname.startsWith('/api/')||u.pathname.startsWith('/auth/'))return;
  if(e.request.mode==='navigate'||u.pathname==='/app.js'||u.pathname==='/index.html'||u.pathname==='/manifest.webmanifest'||u.pathname==='/'){
    e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(r&&r.status===200){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request.mode==='navigate'?'/index.html':e.request,c));}return r;}).catch(()=>caches.match(e.request.mode==='navigate'?'/index.html':e.request)));
    return;
  }
  e.respondWith(fetch(e.request).then(r=>{if(r&&r.status===200){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));}return r;}).catch(()=>caches.match(e.request)));
});`;
          fs.writeFileSync(path.resolve(distDir, 'sw.js'), swCode, 'utf8');

          // 5. Keep clean production files (omit _redirects so Cloudflare Workers wrangler deploy never throws infinite-loop errors)
          const keepFiles = new Set(['index.html', 'app.js', 'manifest.webmanifest', 'sw.js', '_headers', 'assets']);
          for (const item of fs.readdirSync(distDir)) {
            if (!keepFiles.has(item)) {
              fs.rmSync(path.resolve(distDir, item), { recursive: true, force: true });
            }
          }
        },
      },
    ],
    build: {
      outDir: path.resolve(rootDir, 'dist'),
      minify: 'oxc' as const,
      assetsInlineLimit: 100000,
      cssCodeSplit: false,
      chunkSizeWarningLimit: 4000,
      rolldownOptions: {
        output: {
          codeSplitting: false,
        },
      },
    },
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
