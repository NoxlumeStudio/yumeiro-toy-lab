import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const BLOCKED_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
]);

app.use((req, res, next) => {
  const normalized = path.posix.normalize(req.path);
  if (
    BLOCKED_PATHS.has(normalized) ||
    normalized.startsWith('/node_modules') ||
    normalized.split('/').some((segment) => segment.startsWith('.') && segment.length > 1)
  ) {
    return res.status(404).end();
  }
  next();
});

app.use(
  express.static(__dirname, {
    index: 'index.html',
    setHeaders: (res, filePath) => {
      const base = path.basename(filePath);
      if (filePath.endsWith('.mjs')) {
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
      } else if (filePath.endsWith('.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      }
      if (base === 'sw.js' || base === 'pwa-version.json') {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      } else if (base === 'manifest.webmanifest' || base === 'index.html') {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  }),
);

const DELIVERABLE_FILES = new Set([
  'yumeiro-asset-spec-visual-final.csv',
  'yumeiro-ui-asset-layout-final.md',
  'yumeiro-image-prompts-final.md',
  'yumeiro-visual-handoff-final.md',
  'yumeiro-ui-components-final.csv',
  'yumeiro-ui-components-layout-final.md',
  'yumeiro-ui-components-prompts-final.md',
  'yumeiro-visual-production-final.zip',
  'yumeiro-v3.1-3.2-additional-assets-inventory.csv',
  'yumeiro-v3.1-3.2-image-prompts-and-inventory.md',
  'yumeiro-v3.1-3.2-additional-assets-package.zip',
  'yumeiro-v3.3-review-package.zip',
]);

app.get('/download/:file', (req, res) => {
  const { file } = req.params;
  if (!DELIVERABLE_FILES.has(file)) {
    return res.status(404).end();
  }
  return res.download(path.join(__dirname, file), file);
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
