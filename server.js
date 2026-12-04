import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

// Prevent serving server/config/internal project files as static assets
const BLOCKED_PREFIXES = [
  '/.git',
  '/.github',
  '/.env',
  '/node_modules',
  '/tests',
  '/docs',
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/firebase.json',
  '/firestore.rules',
  '/firestore.indexes.json',
  '/.firebaserc',
  '/.gitignore',
];

app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (BLOCKED_PREFIXES.some((prefix) => reqPath === prefix || reqPath.startsWith(`${prefix}/`) || reqPath.startsWith(`${prefix}.`))) {
    return res.status(404).send('Not found');
  }
  next();
});

app.get('/config/firebase-config.js', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  if (process.env.FIREBASE_API_KEY && process.env.FIREBASE_PROJECT_ID) {
    const envConfig = {
      FIREBASE_API_KEY: process.env.FIREBASE_API_KEY || '',
      FIREBASE_AUTH_DOMAIN: process.env.FIREBASE_AUTH_DOMAIN || '',
      FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID || '',
      FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET || '',
      FIREBASE_APP_ID: process.env.FIREBASE_APP_ID || '',
      FIREBASE_MESSAGING_SENDER_ID: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
      FIREBASE_MEASUREMENT_ID: process.env.FIREBASE_MEASUREMENT_ID || '',
    };
    res.type('application/javascript');
    return res.send(`globalThis.STUDIODESK_ENV = ${JSON.stringify(envConfig, null, 2)};\n`);
  }
  next();
});

app.get('/sw.js', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache');
  next();
});

app.use(express.static(__dirname, {
  extensions: ['html'],
  dotfiles: 'ignore',
}));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`StudioDesk listening on http://${HOST}:${PORT}`);
});
