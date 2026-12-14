import mongoose from 'mongoose';

const pillarSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    radius: { type: Number, required: true },
    label: { type: String, required: true }
  },
  { _id: false }
);

const speakerSchema = new mongoose.Schema(
  {
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    angle: { type: Number, required: true },
    spread: { type: Number, required: true }
  },
  { _id: false }
);

const tierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    rows: [{ type: String, required: true }],
    startY: { type: Number, required: true },
    rowSpacing: { type: Number, required: true },
    seatsPerRow: { type: Number, required: true },
    seatSpacing: { type: Number, required: true }
  },
  { _id: false }
);

const venueSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    city: { type: String, required: true },
    type: { type: String, enum: ['concert', 'theatre', 'movie'], required: true },
    isOpenGround: { type: Boolean, default: false },
    eventTitle: { type: String, required: true },
    subtitle: { type: String, default: '' },
    description: { type: String, default: '' },
    posterUrl: { type: String, default: '' },
    language: { type: String, default: '' },
    category: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    trailerYoutubeId: { type: String, default: '' },
    showtimes: [{ type: String }],
    distanceKm: { type: String, default: '' },
    cancellable: { type: Boolean, default: false },
    interiorTheme: {
      style: { type: String, default: 'inox-gold' },
      wallColor: { type: String, default: '#0e1018' },
      seatColor: { type: String, default: '#7a1432' },
      headrestColor: { type: String, default: '#560d23' },
      ledColor: { type: String, default: '#ffb627' },
      slope: { type: Number, default: 0.24 }
    },
    widthMetres: { type: Number, required: true },
    heightMetres: { type: Number, required: true },
    pixelsPerMetre: { type: Number, default: 30 },
    stage: {
      x1: Number,
      x2: Number,
      y: Number,
      depth: Number,
      floorHeight: Number,
      focusHeight: Number
    },
    pillars: [pillarSchema],
    speakers: [speakerSchema],
    tiers: [tierSchema],
    takenSeats: [{ type: String }]
  },
  { timestamps: true }
);

export const Venue = mongoose.model('Venue', venueSchema);
