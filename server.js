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

app.get('/api/config', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    firebase: getFirebaseConfig(),
    gdriveScriptUrl: process.env.GDRIVE_SCRIPT_URL || ''
  });
});

app.get('/', (_req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/index.html', (_req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
