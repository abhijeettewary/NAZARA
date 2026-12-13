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
    trailerYoutubeId: { type: String, default: '' },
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
