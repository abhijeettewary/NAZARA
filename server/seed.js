import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import 'dotenv/config';
import mongoose from 'mongoose';
import { Venue } from './models/Venue.js';

const initialVenues = [
  {
    slug: 'regal-screen-2',
    name: 'Regal Screen 2 (Dolby)',
    city: 'Kolkata',
    type: 'movie',
    trailerYoutubeId: 'BPZkZpGMpXA',
    widthMetres: 24,
    heightMetres: 20,
    pixelsPerMetre: 34,
    stage: {
      x1: 4.5,
      x2: 19.5,
      y: 2.0,
      depth: 0.6,
      floorHeight: 1.4,
      focusHeight: 4.2
    },
    pillars: [],
    speakers: [
      { x: 4.2, y: 2.4, angle: 75, spread: 70 },
      { x: 19.8, y: 2.4, angle: 105, spread: 70 }
    ],
    tiers: [
      {
        name: 'Classic',
        price: 280,
        rows: ['A', 'B', 'C'],
        startY: 5.4,
        rowSpacing: 1.25,
        seatsPerRow: 14,
        seatSpacing: 0.95
      },
      {
        name: 'Prime',
        price: 380,
        rows: ['D', 'E', 'F', 'G'],
        startY: 9.6,
        rowSpacing: 1.25,
        seatsPerRow: 14,
        seatSpacing: 0.95
      },
      {
        name: 'Recliner',
        price: 580,
        rows: ['H', 'I'],
        startY: 15.2,
        rowSpacing: 1.5,
        seatsPerRow: 10,
        seatSpacing: 1.2
      }
    ],
    takenSeats: ['D-7', 'D-8', 'E-6', 'E-7', 'F-8', 'H-5', 'H-6']
  },
  {
    slug: 'harbour-arena',
    name: 'Harbour Arena',
    city: 'Kolkata',
    type: 'concert',
    trailerYoutubeId: '',
    widthMetres: 32,
    heightMetres: 22,
    pixelsPerMetre: 30,
    stage: {
      x1: 9,
      x2: 23,
      y: 2.5,
      depth: 1.6,
      floorHeight: 1.5,
      focusHeight: 3.2
    },
    pillars: [
      { id: 'P1', x: 11.4, y: 10.6, radius: 0.65, label: 'Pillar A' },
      { id: 'P2', x: 20.6, y: 10.6, radius: 0.65, label: 'Pillar B' }
    ],
    speakers: [
      { x: 8.6, y: 3.0, angle: 75, spread: 60 },
      { x: 23.4, y: 3.0, angle: 105, spread: 60 }
    ],
    tiers: [
      {
        name: 'VIP Front',
        price: 2500,
        rows: ['A', 'B', 'C'],
        startY: 5.0,
        rowSpacing: 1.15,
        seatsPerRow: 16,
        seatSpacing: 1.1
      },
      {
        name: 'Gold',
        price: 1500,
        rows: ['D', 'E', 'F', 'G'],
        startY: 9.2,
        rowSpacing: 1.15,
        seatsPerRow: 18,
        seatSpacing: 1.1
      },
      {
        name: 'Silver',
        price: 800,
        rows: ['H', 'I', 'J'],
        startY: 14.8,
        rowSpacing: 1.15,
        seatsPerRow: 20,
        seatSpacing: 1.1
      }
    ],
    takenSeats: ['A-7', 'A-8', 'B-4', 'D-9', 'E-10', 'F-5', 'F-6', 'G-12', 'H-15']
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    for (const v of initialVenues) {
      await Venue.findOneAndUpdate({ slug: v.slug }, v, {
        upsert: true,
        returnDocument: 'after'
      });
    }
    console.log('MongoDB seeded with NAZARA movie theatre & concert arena.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
