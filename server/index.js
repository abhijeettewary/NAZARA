import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'NAZARA', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`NAZARA running at http://localhost:${PORT}`);
  console.log(`Phase 1 test page: http://localhost:${PORT}/des.html`);
});
