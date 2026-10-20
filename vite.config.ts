import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  plugins: [
    {
      name: 'audio-save-endpoint',
      configureServer(server) {
        server.middlewares.use('/api/save-audio', (req, res) => {
          if (req.method === 'POST') {
            const chunks: Buffer[] = [];
            req.on('data', chunk => chunks.push(chunk));
            req.on('end', () => {
              try {
                const body = JSON.parse(Buffer.concat(chunks).toString());
                const filename = body.filename || 'sound.wav';
                // Remove base64 header if present
                const base64Data = body.audioBase64.replace(/^data:audio\/\w+;base64,/, '');
                const buffer = Buffer.from(base64Data, 'base64');
                const filePath = path.join(process.cwd(), 'public', 'audio', filename);

                fs.writeFileSync(filePath, buffer);
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true, file: filename, size: buffer.length }));
              } catch (err: any) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err.message }));
              }
            });
          } else {
            res.writeHead(405).end();
          }
        });

        server.middlewares.use('/api/list-audio', (req, res) => {
          try {
            const dir = path.join(process.cwd(), 'public', 'audio');
            if (!fs.existsSync(dir)) {
              res.writeHead(200, { 'Content-Type': 'application/json' });
              return res.end(JSON.stringify([]));
            }
            const files = fs.readdirSync(dir)
              .filter(f => f.endsWith('.wav') || f.endsWith('.mp3') || f.endsWith('.ogg'))
              .map(f => {
                const stat = fs.statSync(path.join(dir, f));
                return {
                  name: f,
                  size: stat.size,
                  mtime: stat.mtimeMs
                };
              });
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(files));
          } catch (e: any) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: e.message }));
          }
        });
      }
    }
  ]
});
