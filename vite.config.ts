import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { runLiveSeoAudit } from './api/seo-audit';

function localApiPlugin(): Plugin {
  return {
    name: 'fastflow-local-api',
    configureServer(server) {
      server.middlewares.use('/api/seo-audit', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        try {
          const parsed = new URL(req.url || '/', 'http://localhost');
          const targetUrl = parsed.searchParams.get('url') ?? '';
          if (!targetUrl.trim()) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: 'กรุณาระบุพารามิเตอร์ url' }));
            return;
          }
          const data = await runLiveSeoAudit(targetUrl);
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true, data }));
        } catch (err) {
          res.statusCode = 400;
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'ไม่สามารถสแกน URL ได้',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
