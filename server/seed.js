import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import 'dotenv/config';
import mongoose from 'mongoose';
import { Venue } from './models/Venue.js';

const pjpGeometry = {
  isOpenGround: false,
  widthMetres: 26,
  heightMetres: 23,
  pixelsPerMetre: 30,
  stage: { x1: 5.0, x2: 21.0, y: 2.0, depth: 0.6, floorHeight: 1.4, focusHeight: 4.3 },
  pillars: [],
  speakers: [
    { x: 4.5, y: 2.6, angle: 75, spread: 70 },
    { x: 21.5, y: 2.6, angle: 105, spread: 70 }
  ],
  tiers: [
    { name: 'Normal', price: 240, rows: ['A', 'B'], startY: 5.0, rowSpacing: 1.15, seatsPerRow: 14, seatSpacing: 0.95 },
    { name: 'Executive', price: 260, rows: ['C', 'D', 'E', 'F'], startY: 8.0, rowSpacing: 1.15, seatsPerRow: 16, seatSpacing: 0.95 },
    { name: 'Premium', price: 280, rows: ['G', 'H', 'I', 'J', 'K', 'L'], startY: 13.4, rowSpacing: 1.15, seatsPerRow: 16, seatSpacing: 0.95 },
    { name: 'VIP Recliner', price: 600, rows: ['M'], startY: 21.0, rowSpacing: 1.5, seatsPerRow: 10, seatSpacing: 1.35 }
  ],
  interiorTheme: {
    style: 'pjp-diagonal',
    wallColor: '#7a0f12',
    seatColor: '#12224d',
    headrestColor: '#0b1636',
    ledColor: '#ff5226',
    slope: 0.25
  }
};

const mirajGeometry = {
  isOpenGround: false,
  widthMetres: 22,
  heightMetres: 19,
  pixelsPerMetre: 34,
  stage: { x1: 4.0, x2: 18.0, y: 2.0, depth: 0.6, floorHeight: 1.3, focusHeight: 3.9 },
  pillars: [],
  speakers: [
    { x: 3.8, y: 2.5, angle: 75, spread: 70 },
    { x: 18.2, y: 2.5, angle: 105, spread: 70 }
  ],
  tiers: [
    { name: 'Silver', price: 210, rows: ['A', 'B', 'C'], startY: 5.2, rowSpacing: 1.2, seatsPerRow: 12, seatSpacing: 0.98 },
    { name: 'Gold', price: 260, rows: ['D', 'E', 'F', 'G'], startY: 9.4, rowSpacing: 1.2, seatsPerRow: 14, seatSpacing: 0.98 },
    { name: 'Platinum', price: 420, rows: ['H', 'I'], startY: 15.0, rowSpacing: 1.45, seatsPerRow: 10, seatSpacing: 1.2 }
  ],
  interiorTheme: {
    style: 'miraj-purple',
    wallColor: '#1a1126',
    seatColor: '#4c1438',
    headrestColor: '#330c25',
    ledColor: '#b56bff',
    slope: 0.22
  }
};

const inoxGoldGeometry = {
  isOpenGround: false,
  widthMetres: 24,
  heightMetres: 20,
  pixelsPerMetre: 34,
  stage: { x1: 4.5, x2: 19.5, y: 2.0, depth: 0.6, floorHeight: 1.4, focusHeight: 4.2 },
  pillars: [],
  speakers: [
    { x: 4.2, y: 2.4, angle: 75, spread: 70 },
    { x: 19.8, y: 2.4, angle: 105, spread: 70 }
  ],
  tiers: [
    { name: 'Classic', price: 280, rows: ['A', 'B', 'C'], startY: 5.4, rowSpacing: 1.25, seatsPerRow: 14, seatSpacing: 0.95 },
    { name: 'Prime', price: 380, rows: ['D', 'E', 'F', 'G'], startY: 9.6, rowSpacing: 1.25, seatsPerRow: 14, seatSpacing: 0.95 },
    { name: 'Insignia Recliner', price: 620, rows: ['H', 'I'], startY: 15.2, rowSpacing: 1.5, seatsPerRow: 10, seatSpacing: 1.2 }
  ],
  interiorTheme: {
    style: 'inox-gold',
    wallColor: '#12131c',
    seatColor: '#7a1432',
    headrestColor: '#560d23',
    ledColor: '#ffb627',
    slope: 0.24
  }
};

const imaxGeometry = {
  isOpenGround: false,
  widthMetres: 28,
  heightMetres: 22,
  pixelsPerMetre: 30,
  stage: { x1: 3.0, x2: 25.0, y: 2.0, depth: 0.6, floorHeight: 1.1, focusHeight: 5.2 },
  pillars: [],
  speakers: [
    { x: 2.8, y: 2.5, angle: 72, spread: 75 },
    { x: 25.2, y: 2.5, angle: 108, spread: 75 }
  ],
  tiers: [
    { name: 'IMAX Lower', price: 420, rows: ['A', 'B', 'C'], startY: 5.2, rowSpacing: 1.25, seatsPerRow: 18, seatSpacing: 0.95 },
    { name: 'IMAX Prime', price: 540, rows: ['D', 'E', 'F', 'G', 'H'], startY: 9.4, rowSpacing: 1.25, seatsPerRow: 18, seatSpacing: 0.95 },
    { name: 'IMAX Lounge', price: 780, rows: ['I', 'J'], startY: 16.4, rowSpacing: 1.5, seatsPerRow: 12, seatSpacing: 1.25 }
  ],
  interiorTheme: {
    style: 'imax-blue',
    wallColor: '#0b101d',
    seatColor: '#192a4d',
    headrestColor: '#101c36',
    ledColor: '#38bdf8',
    slope: 0.32
  }
};

// 1. Kala Mandir Auditorium, Shakespeare Sarani, Kolkata (~1,100 capacity, classic teak wood + crimson velvet + elevated balcony)
const kalaMandirGeometry = {
  isOpenGround: false,
  widthMetres: 26,
  heightMetres: 24,
  pixelsPerMetre: 30,
  stage: { x1: 6.2, x2: 19.8, y: 4.5, depth: 3.8, floorHeight: 1.2, focusHeight: 2.9 },
  pillars: [
    { id: 'P1', x: 7.4, y: 15.2, radius: 0.42, label: 'Balcony Column L' },
    { id: 'P2', x: 18.6, y: 15.2, radius: 0.42, label: 'Balcony Column R' }
  ],
  speakers: [
    { x: 5.9, y: 4.6, angle: 75, spread: 64 },
    { x: 20.1, y: 4.6, angle: 105, spread: 64 }
  ],
  tiers: [
    { name: 'Orchestra Stall', price: 1800, rows: ['A', 'B', 'C', 'D'], startY: 6.4, rowSpacing: 1.15, seatsPerRow: 16, seatSpacing: 1.02 },
    { name: 'Dress Stall', price: 1350, rows: ['E', 'F', 'G', 'H'], startY: 11.4, rowSpacing: 1.15, seatsPerRow: 18, seatSpacing: 1.02 },
    { name: 'Upper Balcony', price: 850, rows: ['BA', 'BB', 'BC', 'BD'], startY: 17.6, rowSpacing: 1.25, seatsPerRow: 18, seatSpacing: 1.02 }
  ],
  interiorTheme: {
    style: 'kala-mandir-heritage',
    wallColor: '#8d5d36',
    seatColor: '#6d0f1e',
    headrestColor: '#4c0a14',
    ledColor: '#f5c774',
    slope: 0.14
  }
};

// 2. Science City Main Auditorium, EM Bypass, Kolkata (~2,200 capacity, wide 24m grand stage, dark walnut & slate baffles, navy seating)
const scienceCityGeometry = {
  isOpenGround: false,
  widthMetres: 34,
  heightMetres: 26,
  pixelsPerMetre: 26,
  stage: { x1: 5.0, x2: 29.0, y: 4.8, depth: 4.2, floorHeight: 1.35, focusHeight: 3.3 },
  pillars: [],
  speakers: [
    { x: 4.6, y: 4.9, angle: 72, spread: 70 },
    { x: 29.4, y: 4.9, angle: 108, spread: 70 }
  ],
  tiers: [
    { name: 'Grand Front', price: 2400, rows: ['A', 'B', 'C', 'D'], startY: 6.8, rowSpacing: 1.15, seatsPerRow: 22, seatSpacing: 1.05 },
    { name: 'Main Tier', price: 1600, rows: ['E', 'F', 'G', 'H', 'I'], startY: 11.8, rowSpacing: 1.15, seatsPerRow: 24, seatSpacing: 1.05 },
    { name: 'Grand Balcony', price: 950, rows: ['BA', 'BB', 'BC', 'BD'], startY: 19.2, rowSpacing: 1.25, seatsPerRow: 24, seatSpacing: 1.05 }
  ],
  interiorTheme: {
    style: 'science-city-grand',
    wallColor: '#3a2c24',
    seatColor: '#192b52',
    headrestColor: '#111d38',
    ledColor: '#93c5fd',
    slope: 0.16
  }
};

// 3. Tata Auditorium, XLRI Campus, Jamshedpur (~1,500 capacity, warm geometric walnut acoustic walls, amber coves, deep maroon seating)
const tataXlriGeometry = {
  isOpenGround: false,
  widthMetres: 28,
  heightMetres: 24,
  pixelsPerMetre: 29,
  stage: { x1: 6.2, x2: 21.8, y: 4.4, depth: 3.6, floorHeight: 1.25, focusHeight: 3.0 },
  pillars: [],
  speakers: [
    { x: 5.9, y: 4.5, angle: 74, spread: 68 },
    { x: 22.1, y: 4.5, angle: 106, spread: 68 }
  ],
  tiers: [
    { name: 'Front Amphitheatre', price: 1600, rows: ['A', 'B', 'C', 'D'], startY: 6.4, rowSpacing: 1.15, seatsPerRow: 18, seatSpacing: 1.02 },
    { name: 'Mid Auditorium', price: 1100, rows: ['E', 'F', 'G', 'H'], startY: 11.4, rowSpacing: 1.15, seatsPerRow: 20, seatSpacing: 1.02 },
    { name: 'Upper Balcony', price: 700, rows: ['BA', 'BB', 'BC'], startY: 17.8, rowSpacing: 1.25, seatsPerRow: 20, seatSpacing: 1.02 }
  ],
  interiorTheme: {
    style: 'tata-xlri-modern',
    wallColor: '#6d4c35',
    seatColor: '#5c1428',
    headrestColor: '#3d0c1a',
    ledColor: '#ffbe63',
    slope: 0.18
  }
};

// Open Ground / Maidan (NO seat map layout and NO 3D preview)
const openGroundGeometry = {
  isOpenGround: true,
  widthMetres: 32,
  heightMetres: 22,
  pixelsPerMetre: 30,
  stage: { x1: 9, x2: 23, y: 2.5, depth: 1.6, floorHeight: 1.5, focusHeight: 3.2 },
  pillars: [],
  speakers: [],
  tiers: [
    { name: 'Fanpit (Standing)', price: 2500, rows: ['F'], startY: 5, rowSpacing: 1, seatsPerRow: 1, seatSpacing: 1 },
    { name: 'Gold Zone (Standing)', price: 1500, rows: ['G'], startY: 8, rowSpacing: 1, seatsPerRow: 1, seatSpacing: 1 },
    { name: 'General Lawn (Standing)', price: 800, rows: ['S'], startY: 11, rowSpacing: 1, seatsPerRow: 1, seatSpacing: 1 }
  ],
  interiorTheme: {
    style: 'open-ground',
    wallColor: '#0e1018',
    seatColor: '#1d2233',
    headrestColor: '#141826',
    ledColor: '#ffb627',
    slope: 0
  }
};

const initialVenues = [
  // ================= JAMSHEDPUR =================
  {
    slug: 'pjp-ramayana-audi1',
    name: 'PJP Cinépolis City Centre Mall — Audi 1 (Atmos)',
    city: 'Jamshedpur',
    type: 'movie',
    eventTitle: 'Ramayana',
    subtitle: 'U · 3h 15m · Epic, Mythological · Hindi',
    description: 'When Ravana conquers the three worlds, Rama enters perilous exile and rises to fight the greatest war ever. Preview PJP Cinépolis Audi 1 in real 3D before booking.',
    posterUrl: 'https://img.youtube.com/vi/lNaSdnz2I8g/maxresdefault.jpg',
    language: 'Hindi',
    category: 'Dolby Atmos',
    featured: true,
    trailerYoutubeId: 'lNaSdnz2I8g',
    showtimes: ['01:20 PM', '03:45 PM', '05:05 PM', '08:50 PM', '10:00 PM'],
    distanceKm: '1.8 km away',
    cancellable: false,
    ...pjpGeometry,
    takenSeats: ['G-7', 'G-8', 'H-9', 'I-8', 'J-6', 'J-7', 'M-4', 'M-5']
  },
  {
    slug: 'miraj-ramayana-scr2',
    name: 'Miraj Cinemas : Chandra Pacific Mall, Golmuri',
    city: 'Jamshedpur',
    type: 'movie',
    eventTitle: 'Ramayana',
    subtitle: 'U · 3h 15m · Epic, Mythological · Hindi',
    description: 'Experience Ramayana in 3D at Miraj Cinemas Golmuri with full 3D seat-angle verification.',
    posterUrl: 'https://img.youtube.com/vi/lNaSdnz2I8g/maxresdefault.jpg',
    language: 'Hindi',
    category: '3D',
    featured: false,
    trailerYoutubeId: 'lNaSdnz2I8g',
    showtimes: ['01:50 PM', '05:40 PM', '09:30 PM'],
    distanceKm: '3.9 km away',
    cancellable: true,
    ...mirajGeometry,
    takenSeats: ['D-5', 'D-6', 'E-7', 'F-6']
  },
  {
    slug: 'pjp-doomsday-audi2',
    name: 'PJP Cinépolis City Centre Mall — Audi 2 (Atmos)',
    city: 'Jamshedpur',
    type: 'movie',
    eventTitle: 'Avengers: Doomsday',
    subtitle: 'UA13+ · Sci-Fi, Action · English',
    description: 'The Avengers, Fantastic Four, and X-Men unite against Doctor Doom. Inspect PJP Cinépolis Audi 2 in 3D with the official trailer playing live.',
    posterUrl: 'https://img.youtube.com/vi/Wb8Tq_HD4E8/maxresdefault.jpg',
    language: 'English',
    category: 'Dolby Atmos',
    featured: true,
    trailerYoutubeId: 'Wb8Tq_HD4E8',
    showtimes: ['08:00 AM', '11:00 AM', '02:00 PM', '06:15 PM', '09:45 PM'],
    distanceKm: '1.8 km away',
    cancellable: false,
    ...pjpGeometry,
    takenSeats: ['C-8', 'D-8', 'E-9', 'G-8', 'G-9', 'H-8', 'M-5']
  },
  {
    slug: 'pjp-king-audi3',
    name: 'PJP Cinépolis City Centre Mall — Audi 3',
    city: 'Jamshedpur',
    type: 'movie',
    eventTitle: 'KING',
    subtitle: 'UA16+ · Action, Thriller · Hindi',
    description: 'Shah Rukh Khan returns in Siddharth Anand’s high-octane action spectacle. Double-click any seat to preview the screen in 3D.',
    posterUrl: 'https://img.youtube.com/vi/ZwyC49bfXGA/maxresdefault.jpg',
    language: 'Hindi',
    category: 'Dolby',
    featured: true,
    trailerYoutubeId: 'ZwyC49bfXGA',
    showtimes: ['12:30 PM', '04:00 PM', '07:30 PM', '10:30 PM'],
    distanceKm: '1.8 km away',
    cancellable: true,
    ...pjpGeometry,
    takenSeats: ['E-7', 'E-8', 'F-7', 'H-6']
  },
  {
    slug: 'miraj-dune3-scr1',
    name: 'Miraj Cinemas : Chandra Pacific Mall, Golmuri',
    city: 'Jamshedpur',
    type: 'movie',
    eventTitle: 'Dune: Part Three',
    subtitle: 'UA16+ · Sci-Fi, Drama · English',
    description: 'Denis Villeneuve’s epic trilogy reaches its breathtaking conclusion. Check your exact screen angle in 3D.',
    posterUrl: 'https://img.youtube.com/vi/NdvqHc56lE0/maxresdefault.jpg',
    language: 'English',
    category: 'Dolby',
    featured: true,
    trailerYoutubeId: 'NdvqHc56lE0',
    showtimes: ['02:15 PM', '06:00 PM', '09:15 PM'],
    distanceKm: '3.9 km away',
    cancellable: true,
    ...mirajGeometry,
    takenSeats: ['D-6', 'E-6', 'E-7']
  },
  {
    slug: 'tata-auditorium-jsr',
    name: 'Tata Auditorium, XLRI Campus',
    city: 'Jamshedpur',
    type: 'concert',
    eventTitle: 'Acoustic Symphony & Live Band Night',
    subtitle: 'Sat, 26 Dec · 7:00 PM · Indoor Auditorium',
    description: 'Live acoustic concert inside Jamshedpur’s iconic 1,500-seat Tata Auditorium at XLRI. Double-click any lower-stall or balcony seat for the architectural 3D view.',
    posterUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80',
    language: 'Hindi',
    category: 'Auditorium',
    featured: true,
    trailerYoutubeId: '',
    showtimes: ['07:00 PM'],
    distanceKm: '2.6 km away',
    cancellable: true,
    ...tataXlriGeometry,
    takenSeats: ['A-7', 'A-8', 'D-9', 'E-10', 'F-8', 'BA-9', 'BA-10']
  },
  {
    slug: 'gopal-maidan-live',
    name: 'Gopal Maidan, Bistupur',
    city: 'Jamshedpur',
    type: 'concert',
    eventTitle: 'Winter Indie & Rock Festival',
    subtitle: 'Sun, 27 Dec · 6:00 PM · Open Ground',
    description: 'Open-air live concert at Gopal Maidan in Bistupur. Standing lawn zones — open ground event with no fixed seat layout.',
    posterUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1000&q=80',
    language: 'Hindi',
    category: 'Open Ground',
    featured: true,
    trailerYoutubeId: '',
    showtimes: ['06:00 PM'],
    distanceKm: '2.1 km away',
    cancellable: false,
    ...openGroundGeometry,
    takenSeats: []
  },

  // ================= KOLKATA =================
  {
    slug: 'inox-southcity-king',
    name: 'INOX South City Mall — Screen 1 (Dolby)',
    city: 'Kolkata',
    type: 'movie',
    eventTitle: 'KING',
    subtitle: 'UA16+ · Action, Thriller · Hindi',
    description: 'Experience KING in Dolby at INOX South City. Double-click any seat to sit inside Screen 1 in 3D with the official trailer playing.',
    posterUrl: 'https://img.youtube.com/vi/ZwyC49bfXGA/maxresdefault.jpg',
    language: 'Hindi',
    category: 'Dolby',
    featured: true,
    trailerYoutubeId: 'ZwyC49bfXGA',
    showtimes: ['01:15 PM', '04:15 PM', '07:30 PM', '10:45 PM'],
    distanceKm: '4.2 km away',
    cancellable: true,
    ...inoxGoldGeometry,
    takenSeats: ['D-7', 'D-8', 'E-6', 'E-7', 'H-5']
  },
  {
    slug: 'inox-quest-imax-doomsday',
    name: 'INOX Quest Mall — IMAX',
    city: 'Kolkata',
    type: 'movie',
    eventTitle: 'Avengers: Doomsday',
    subtitle: 'UA13+ · Sci-Fi, Action · English',
    description: 'Watch Avengers: Doomsday on Kolkata’s giant IMAX screen with steep stadium rake and real 3D seat previews.',
    posterUrl: 'https://img.youtube.com/vi/Wb8Tq_HD4E8/maxresdefault.jpg',
    language: 'English',
    category: 'IMAX',
    featured: true,
    trailerYoutubeId: 'Wb8Tq_HD4E8',
    showtimes: ['10:30 AM', '02:00 PM', '05:30 PM', '09:00 PM'],
    distanceKm: '3.1 km away',
    cancellable: false,
    ...imaxGeometry,
    takenSeats: ['D-8', 'D-9', 'E-9', 'E-10', 'F-8']
  },
  {
    slug: 'inox-southcity-ramayana',
    name: 'INOX South City Mall — Screen 2 (Dolby)',
    city: 'Kolkata',
    type: 'movie',
    eventTitle: 'Ramayana',
    subtitle: 'U · 3h 15m · Epic, Mythological · Hindi',
    description: 'The timeless epic in Dolby at INOX South City. Preview your exact screen angle in 3D before booking.',
    posterUrl: 'https://img.youtube.com/vi/lNaSdnz2I8g/maxresdefault.jpg',
    language: 'Hindi',
    category: 'Dolby',
    featured: true,
    trailerYoutubeId: 'lNaSdnz2I8g',
    showtimes: ['12:45 PM', '04:30 PM', '08:15 PM'],
    distanceKm: '4.2 km away',
    cancellable: true,
    ...inoxGoldGeometry,
    takenSeats: ['C-6', 'D-7', 'E-8']
  },
  {
    slug: 'inox-quest-imax-dune3',
    name: 'INOX Quest Mall — IMAX',
    city: 'Kolkata',
    type: 'movie',
    eventTitle: 'Dune: Part Three',
    subtitle: 'UA16+ · Sci-Fi, Drama · English',
    description: 'Filmed for IMAX. Inspect the steep stadium sightlines and giant curved screen in 3D.',
    posterUrl: 'https://img.youtube.com/vi/NdvqHc56lE0/maxresdefault.jpg',
    language: 'English',
    category: 'IMAX',
    featured: false,
    trailerYoutubeId: 'NdvqHc56lE0',
    showtimes: ['01:00 PM', '04:45 PM', '08:30 PM'],
    distanceKm: '3.1 km away',
    cancellable: false,
    ...imaxGeometry,
    takenSeats: ['E-8', 'E-9', 'F-9']
  },
  {
    slug: 'kala-mandir-auditorium',
    name: 'Kala Mandir Auditorium, Shakespeare Sarani',
    city: 'Kolkata',
    type: 'concert',
    eventTitle: 'Ranjana ft. Anjan Dutt & Band Live',
    subtitle: 'Fri, 25 Dec · 6:30 PM · Heritage Auditorium',
    description: 'An intimate Kolkata live concert at Kala Mandir’s teak-paneled proscenium hall. Inspect balcony columns and preview your real 3D seat view.',
    posterUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80',
    language: 'Bengali',
    category: 'Auditorium',
    featured: true,
    trailerYoutubeId: '',
    showtimes: ['06:30 PM'],
    distanceKm: '3.4 km away',
    cancellable: true,
    ...kalaMandirGeometry,
    takenSeats: ['A-6', 'B-7', 'D-9', 'E-10', 'F-6', 'BA-8', 'BA-9']
  },
  {
    slug: 'science-city-main-audi',
    name: 'Science City Main Auditorium, EM Bypass',
    city: 'Kolkata',
    type: 'concert',
    eventTitle: 'Kolkata Grand Symphony & Live Orchestra',
    subtitle: 'Sat, 26 Dec · 7:00 PM · Grand Auditorium',
    description: 'Eastern India’s largest 2,200-seat auditorium with a sweeping 24-metre stage. Preview lower stalls or the elevated Grand Balcony in 3D.',
    posterUrl: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?auto=format&fit=crop&w=1000&q=80',
    language: 'Hindi',
    category: 'Auditorium',
    featured: true,
    trailerYoutubeId: '',
    showtimes: ['07:00 PM'],
    distanceKm: '5.8 km away',
    cancellable: true,
    ...scienceCityGeometry,
    takenSeats: ['A-10', 'A-11', 'E-12', 'F-12', 'BA-11', 'BA-12']
  },
  {
    slug: 'harbour-arena',
    name: 'Aquatica Ground, New Town',
    city: 'Kolkata',
    type: 'concert',
    eventTitle: 'Shreya Ghoshal — The Unstoppable Tour',
    subtitle: 'Sat, 26 Dec · 6:00 PM · Open Ground',
    description: 'An open-air winter concert at Aquatica Ground in New Town. Standing zones — no fixed seat layout.',
    posterUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1000&q=80',
    language: 'Hindi',
    category: 'Open Ground',
    featured: true,
    trailerYoutubeId: '',
    showtimes: ['06:00 PM'],
    distanceKm: '7.5 km away',
    cancellable: false,
    ...openGroundGeometry,
    takenSeats: []
  },
  {
    slug: 'eco-park-hugel',
    name: 'Eco Park Open Ground, New Town',
    city: 'Kolkata',
    type: 'concert',
    eventTitle: 'Hugel India Tour | Kolkata',
    subtitle: 'Fri, 25 Dec · 4:00 PM · Open Ground EDM',
    description: 'Open-air electronic music festival at Eco Park. Standing zones — no seat map or 3D preview.',
    posterUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1000&q=80',
    language: 'English',
    category: 'Open Ground',
    featured: true,
    trailerYoutubeId: '',
    showtimes: ['04:00 PM'],
    distanceKm: '9.0 km away',
    cancellable: false,
    ...openGroundGeometry,
    takenSeats: []
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await Venue.deleteMany({});
    await Venue.insertMany(initialVenues);
    console.log('MongoDB seeded with Kala Mandir, Science City, Tata Auditorium XLRI, movie theatres, and open grounds.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
