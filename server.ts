import express from 'express';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const CONFIG_JSON_PATH = path.resolve(__dirname, 'src/studio/permanentCharacterConfig.json');
const HAIR_DIR_PATH = path.resolve(__dirname, 'public/assets/hair');
const MANIFEST_JSON_PATH = path.resolve(HAIR_DIR_PATH, 'manifest.json');
const PERMANENT_GLB_PATH = path.resolve(HAIR_DIR_PATH, 'permanent-hair.glb');
const DIST_DIR_PATH = path.resolve(__dirname, 'dist');

interface CommitPayload {
  configJson?: string;
  manifestJson?: string;
  glbBase64?: string | null;
  hasGlb?: boolean;
}

async function startServer() {
  const app = express();

  let viteServer: {
    middlewares: express.RequestHandler;
    moduleGraph: {
      getModulesByFile: (file: string) => Set<unknown> | undefined;
      invalidateModule: (mod: never) => void;
    };
  } | null = null;

  app.post(
    '/api/permanent-character/commit',
    express.json({ limit: '64mb' }),
    async (req, res) => {
      try {
        const body = (req.body ?? {}) as CommitPayload;
        if (typeof body.configJson !== 'string' || typeof body.manifestJson !== 'string') {
          res.status(400).json({ ok: false, error: 'Payload konfigurasi tidak lengkap.' });
          return;
        }

        if (IS_PRODUCTION || !existsSync(path.dirname(CONFIG_JSON_PATH))) {
          res.json({ ok: true, persistedToSource: false, reason: 'production_readonly' });
          return;
        }

        const parsedConfig = JSON.parse(body.configJson) as Record<string, unknown>;
        const parsedManifest = JSON.parse(body.manifestJson) as Record<string, unknown>;

        let nextSchemaVersion =
          typeof parsedConfig.schemaVersion === 'number' && Number.isFinite(parsedConfig.schemaVersion)
            ? parsedConfig.schemaVersion
            : 6;

        if (existsSync(CONFIG_JSON_PATH)) {
          try {
            const existingRaw = await fs.readFile(CONFIG_JSON_PATH, 'utf8');
            const existingCfg = JSON.parse(existingRaw) as { schemaVersion?: unknown };
            if (typeof existingCfg.schemaVersion === 'number') {
              nextSchemaVersion = Math.max(nextSchemaVersion, existingCfg.schemaVersion + 1);
            }
          } catch {
            // keep incoming schemaVersion
          }
        }

        parsedConfig.schemaVersion = nextSchemaVersion;

        await fs.mkdir(HAIR_DIR_PATH, { recursive: true });

        const hasGlb =
          Boolean(body.hasGlb) &&
          typeof body.glbBase64 === 'string' &&
          body.glbBase64.length > 0;

        if (hasGlb && typeof body.glbBase64 === 'string') {
          const glbBytes = Buffer.from(body.glbBase64, 'base64');
          if (glbBytes.byteLength === 0) {
            res.status(400).json({ ok: false, error: 'Data biner GLB kosong.' });
            return;
          }
          await fs.writeFile(PERMANENT_GLB_PATH, glbBytes);
        } else if (existsSync(PERMANENT_GLB_PATH)) {
          await fs.rm(PERMANENT_GLB_PATH, { force: true });
        }

        await fs.writeFile(MANIFEST_JSON_PATH, JSON.stringify(parsedManifest, null, 2) + '\n', 'utf8');
        await fs.writeFile(CONFIG_JSON_PATH, JSON.stringify(parsedConfig, null, 2) + '\n', 'utf8');

        if (viteServer) {
          const mods = viteServer.moduleGraph.getModulesByFile(CONFIG_JSON_PATH);
          if (mods) {
            for (const mod of mods) {
              viteServer.moduleGraph.invalidateModule(mod as never);
            }
          }
        }

        res.json({
          ok: true,
          persistedToSource: true,
          schemaVersion: nextSchemaVersion,
          hasGlb,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal menyimpan karakter permanen.';
        res.status(500).json({ ok: false, error: message });
      }
    }
  );

  app.use(
    '/assets/hair',
    express.static(HAIR_DIR_PATH, {
      etag: false,
      lastModified: false,
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'no-store');
      },
    })
  );

  if (!IS_PRODUCTION) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    viteServer = vite;
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR_PATH));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR_PATH, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
