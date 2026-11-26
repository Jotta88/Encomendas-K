import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'blocked_configs.json');

const DEFAULT_CONFIG = {
  isStoreClosed: false,
  closeAfter19: false,
  dates: [],
  hours: [],
  sizes: [],
  models: [],
  massas: [],
  recheiosTradicionais: [],
  recheiosEspeciais: [],
  adicionaisTorta: [],
  empadaoFormas: [],
  empadaoRecheios: [],
  empadaoAdicionais: [],
  boxTamanhos: [],
  boxSabores: [],
  miniSalgadoQtds: [],
  miniSalgadoSabores: [],
  miniBoloTipos: [],
  miniBoloMassas: [],
  miniBoloSabores: [],
  tortaSalgadaSabores: []
};

function readConfig() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Error reading config file:', e);
  }
  return DEFAULT_CONFIG;
}

function writeConfig(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (e) {
    console.error('Error writing config file:', e);
    return false;
  }
}

app.use(express.json({ limit: '10mb' }));

// API Endpoints for blocked configs
app.get('/api/blocked-configs', (req, res) => {
  const config = readConfig();
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json(config);
});

app.post('/api/blocked-configs', (req, res) => {
  const newConfig = req.body;
  if (!newConfig || typeof newConfig !== 'object') {
    return res.status(400).json({ error: 'Invalid config payload' });
  }
  const success = writeConfig(newConfig);
  if (success) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json({ success: true, config: newConfig });
  } else {
    res.status(500).json({ error: 'Failed to write config' });
  }
});

// Serve static files from Vite build output
app.use(express.static(path.join(__dirname, 'dist')));

// SPA Fallback: send index.html for non-API routes (compatible with Express 4 & 5)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
