import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

function getFirebaseConfig() {
  const appletConfigPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(appletConfigPath)) {
    try {
      const raw = fs.readFileSync(appletConfigPath, 'utf-8');
      return JSON.parse(raw);
    } catch (err) {
      console.warn('Failed to parse firebase-applet-config.json:', err.message);
    }
  }

  return {
    apiKey: process.env.FIREBASE_API_KEY || '',
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.FIREBASE_APP_ID || ''
  };
}

const imageStaticOptions = {
  index: false,
  dotfiles: 'ignore',
  maxAge: '1d'
};

app.use('/assets/images', express.static(path.join(__dirname, 'public/assets/images'), imageStaticOptions));
app.use('/public/assets/images', express.static(path.join(__dirname, 'public/assets/images'), imageStaticOptions));
app.use('/src/assets/images', express.static(path.join(__dirname, 'src/assets/images'), imageStaticOptions));

function getRuntimeConfig() {
  return {
    firebase: getFirebaseConfig(),
    gdriveScriptUrl: process.env.GDRIVE_SCRIPT_URL || ''
  };
}

function serializeForInlineScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function serveIndexHtml(_req, res) {
  res.set('Cache-Control', 'no-store');
  res.type('html');
  try {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');
    const inlineScript = `<script>window.__APP_RUNTIME_CONFIG__ = ${serializeForInlineScript(getRuntimeConfig())};</script>`;
    const injected = html.includes('</head>')
      ? html.replace('</head>', `    ${inlineScript}\n</head>`)
      : `${inlineScript}\n${html}`;
    res.send(injected);
  } catch (err) {
    console.error('Failed to serve index.html:', err.message);
    res.status(500).send('Internal Server Error');
  }
}

app.get('/api/config', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(getRuntimeConfig());
});

app.get('/firebase-applet-config.json', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(getFirebaseConfig());
});

app.get(['/', '/index.html', '/PT-BIDAKARA-INDAH-SEJAHTERA', '/pt-bidakara-indah-sejahtera'], (req, res) => {
  if (req.path.length > 1 && req.path.endsWith('/')) {
    return res.redirect(301, req.path.slice(0, -1));
  }
  return serveIndexHtml(req, res);
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
