import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, '../..');
const DEFAULT_PUBLIC_DIR = join(REPO_ROOT, 'public');

/** @type {{ urlPrefix: string, dir: string }[]} */
const STATIC_MOUNTS = [
  { urlPrefix: '/assets', dir: join(REPO_ROOT, 'assets') },
  { urlPrefix: '/src', dir: join(REPO_ROOT, 'src') },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.gltf': 'model/gltf+json',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

/**
 * @param {object} options
 * @param {number} [options.port=3000]
 * @param {string} [options.publicDir]
 * @param {(ws: import('ws').WebSocket, request: http.IncomingMessage) => void} [options.onConnection]
 */
export function createWsHostServer({ port = 3000, publicDir = DEFAULT_PUBLIC_DIR, onConnection } = {}) {
  /** @type {http.Server | null} */
  let httpServer = null;
  /** @type {WebSocketServer | null} */
  let wss = null;

  /**
   * @param {http.IncomingMessage} req
   * @param {http.ServerResponse} res
   */
  /**
   * @param {string} urlPath
   * @returns {string | null}
   */
  function resolveStaticFile(urlPath) {
    for (const mount of STATIC_MOUNTS) {
      if (urlPath === mount.urlPrefix || urlPath.startsWith(`${mount.urlPrefix}/`)) {
        const subPath = urlPath.slice(mount.urlPrefix.length) || '/';
        const resolved = normalize(join(mount.dir, subPath));
        if (resolved.startsWith(normalize(mount.dir))) {
          return resolved;
        }
      }
    }

    const relativePath = urlPath === '/' ? '/index.html' : urlPath;
    const resolved = normalize(join(publicDir, relativePath));
    if (resolved.startsWith(normalize(publicDir))) {
      return resolved;
    }
    return null;
  }

  async function serveStatic(req, res) {
    const urlPath = req.url?.split('?')[0] ?? '/';
    const resolved = resolveStaticFile(urlPath);

    if (!resolved) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (!existsSync(resolved)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const fileStat = await stat(resolved);
    if (!fileStat.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const ext = extname(resolved);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' });
    createReadStream(resolved).pipe(res);
  }

  return {
    port,
    publicDir,

    start() {
      return new Promise((resolve, reject) => {
        httpServer = http.createServer((req, res) => {
          serveStatic(req, res).catch(() => {
            if (!res.headersSent) {
              res.writeHead(500);
            }
            res.end('Internal server error');
          });
        });

        wss = new WebSocketServer({ server: httpServer });

        wss.on('connection', (ws, request) => {
          onConnection?.(ws, request);
        });

        httpServer.on('error', reject);
        httpServer.listen(port, '0.0.0.0', () => {
          resolve(undefined);
        });
      });
    },

    async stop() {
      await new Promise((resolve) => {
        if (wss) {
          for (const client of wss.clients) {
            client.close();
          }
          wss.close(() => resolve(undefined));
        } else {
          resolve(undefined);
        }
      });

      await new Promise((resolve) => {
        if (httpServer) {
          httpServer.close(() => resolve(undefined));
        } else {
          resolve(undefined);
        }
      });

      httpServer = null;
      wss = null;
    },

    get httpServer() {
      return httpServer;
    },

    get wss() {
      return wss;
    },
  };
}

/**
 * Start HTTP + WebSocket host wired to bootstrap.
 *
 * @param {object} options
 * @param {number} [options.port]
 * @param {() => import('../core/ServiceLocator.js').ServiceLocator} options.getLocator
 * @param {() => number} options.getTickCount
 * @param {(dt: number) => void} [options.onTick]
 * @param {string} [options.publicDir]
 */
export async function startWsHost({ port = 3000, getLocator, getTickCount, onTick, publicDir } = {}) {
  const { wireSessionSync } = await import('./SessionSync.js');
  const locator = getLocator();
  const sessionSync = wireSessionSync(locator, getTickCount);
  await sessionSync.startHost({ port, publicDir });

  if (onTick) {
    let last = Date.now();
    setInterval(() => {
      const now = Date.now();
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      onTick(dt);
    }, 1000 / 60);
  }

  return sessionSync;
}

const isDirectRun = process.argv[1]
  && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  const port = Number(process.env.PORT || 3000);

  async function main() {
    const { startHost, tick, getLocator, getTickCount } = await import('../core/bootstrap.js');
    startHost({ initialPhase: 'travel' });
    await startWsHost({ port, getLocator, getTickCount, onTick: tick });
    console.log(`Space Rocks host listening on http://0.0.0.0:${port}`);
  }

  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
