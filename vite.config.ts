import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { runLiveSeoAudit } from './api/seo-audit';
import { runLiveKeywordIdeas } from './api/keyword-ideas';
import { runBatchUptimeCheck, type UptimeCheckTarget } from './api/check-uptime';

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

      server.middlewares.use('/api/keyword-ideas', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        try {
          const parsed = new URL(req.url || '/', 'http://localhost');
          const seed = parsed.searchParams.get('seed') ?? '';
          if (!seed.trim()) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: 'กรุณาระบุพารามิเตอร์ seed' }));
            return;
          }
          const data = await runLiveKeywordIdeas(seed);
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true, data }));
        } catch (err) {
          res.statusCode = 400;
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'ไม่สามารถดึงไอเดียคีย์เวิร์ดได้',
            })
          );
        }
      });

      server.middlewares.use('/api/check-uptime', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
            targets?: UptimeCheckTarget[];
          };
          const targets = body?.targets ?? [];
          if (!Array.isArray(targets) || targets.length === 0) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: 'กรุณาส่งรายการเว็บไซต์' }));
            return;
          }
          const results = await runBatchUptimeCheck(targets);
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true, results }));
        } catch (err) {
          res.statusCode = 400;
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'ตรวจสอบสถานะเว็บไซต์ไม่สำเร็จ',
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
