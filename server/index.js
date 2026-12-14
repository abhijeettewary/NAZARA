import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { Venue } from './models/Venue.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'NAZARA',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// MUST stay above /api/venues/:slug
app.get('/api/venues/cities', async (req, res) => {
  try {
    const cities = await Venue.distinct('city');
    res.json(cities.sort());
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch cities from MongoDB.' });
  }
});

app.get('/api/venues', async (req, res) => {
  try {
    const filter = {};
    if (req.query.type) {
      filter.type = req.query.type.trim().toLowerCase();
    }
    if (req.query.city) {
      filter.city = new RegExp(`^${req.query.city.trim()}$`, 'i');
    }
    const venues = await Venue.find(filter).sort({ featured: -1, createdAt: -1 }).lean();
    res.json(venues);
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch venues from MongoDB.' });
  }
});

app.get('/api/venues/:slug', async (req, res) => {
  try {
    const venue = await Venue.findOne({ slug: req.params.slug }).lean();
    if (!venue) return res.status(404).json({ error: 'Venue not found.' });
    res.json(venue);
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch venue.' });
  }
});

app.post('/api/venues', async (req, res) => {
  try {
    const created = await Venue.create(req.body);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

async function start() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`NAZARA running at http://localhost:${PORT}`);
      console.log(`Seat studio: http://localhost:${PORT}/booking.html`);
    });
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

start();
