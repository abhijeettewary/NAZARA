import express from 'express';
import { Venue } from '../models/Venue.js';

const router = express.Router();

// GET /api/venues/cities -> distinct cities available in MongoDB
router.get('/cities', async (req, res) => {
  try {
    const cities = await Venue.distinct('city');
    res.json(cities.sort());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/venues?city=Kolkata&type=movie
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.city) {
      filter.city = new RegExp(`^${req.query.city.trim()}$`, 'i');
    }
    if (req.query.type) {
      filter.type = req.query.type.trim().toLowerCase();
    }
    const venues = await Venue.find(filter).sort({ featured: -1, createdAt: -1 });
    res.json(venues);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/venues/:slug
router.get('/:slug', async (req, res) => {
  try {
    const venue = await Venue.findOne({ slug: req.params.slug });
    if (!venue) return res.status(404).json({ error: 'Venue not found' });
    res.json(venue);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
