import {createServer} from 'node:http';
import path from 'node:path';
import express from 'express';
import {createApp} from './app';
import {pool} from './db';

const app = createApp(pool);
const server = createServer(app);
const production = process.env.NODE_ENV === 'production';
let vite: Awaited<ReturnType<typeof import('vite')['createServer']>> | undefined;

if (production) {
  app.use(express.static(path.resolve('dist')));
  app.get('*', (_req, res) => res.sendFile(path.resolve('dist/index.html')));
} else {
  const {createServer: createViteServer} = await import('vite');
  vite = await createViteServer({
    server: {
      middlewareMode: true,
      hmr: process.env.DISABLE_HMR === 'true' ? false : {server},
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

await pool.query('SELECT 1');
server.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => {
  console.log(`Tienda La Esquina: http://localhost:${process.env.PORT || 3000}`);
});

async function shutdown() {
  server.close(async () => {
    await vite?.close();
    await pool.end();
    process.exit(0);
  });
  server.closeIdleConnections();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
