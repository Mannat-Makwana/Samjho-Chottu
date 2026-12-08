import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import type { IncomingMessage } from 'node:http';

// In dev, serve api/*.ts (the same files Vercel deploys as functions) from the Vite server,
// so there's no need for the Vercel CLI. Each file exports GET/POST(request: Request): Response.
function apiDev(): Plugin {
  return {
    name: 'samjho-api-dev',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        const url = new URL(req.url, 'http://localhost');
        const name = url.pathname.slice(5).replace(/\/$/, '');
        if (!/^[a-z-]+$/.test(name)) {
          res.statusCode = 404;
          return res.end('not found');
        }
        try {
          const mod = await server.ssrLoadModule(`/api/${name}.ts`);
          const method = req.method ?? 'GET';
          const handler = mod[method];
          if (typeof handler !== 'function') {
            res.statusCode = 405;
            return res.end('method not allowed');
          }
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }
          const hasBody = method !== 'GET' && method !== 'HEAD';
          const request = new Request(url.href, {
            method,
            headers,
            body: hasBody ? new Uint8Array(await readBody(req)) : undefined,
          });
          const response: Response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (e) {
          if (e instanceof Error) server.ssrFixStacktrace(e);
          console.error(e);
          res.statusCode = 500;
          res.end('server error');
        }
      });
    },
  };
}

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export default defineConfig(({ mode }) => {
  // Server-only env (no VITE_ prefix) for the dev API handlers. Never exposed to the client bundle.
  // Variables already set in the shell win over .env files.
  for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ''))) process.env[k] ??= v;
  return {
    plugins: [
      react(),
      tailwindcss(),
      apiDev(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        includeAssets: ['icon.svg'],
        manifest: {
          name: 'Samjho: read and understand',
          short_name: 'Samjho',
          description: 'A reading tutor that notices when you are stuck.',
          theme_color: '#2f6b3a',
          background_color: '#f6f1e4',
          display: 'standalone',
          start_url: '/',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname === '/api/pack',
              handler: 'NetworkFirst',
              options: { cacheName: 'samjho-pack', networkTimeoutSeconds: 4 },
            },
          ],
        },
      }),
    ],
    build: { target: 'es2020' },
  };
});
