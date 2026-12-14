import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import 'dotenv/config';
import mongoose from 'mongoose';
import { Venue } from './models/Venue.js';

const POSTERS = {
  ramayana: 'https://image.tmdb.org/t/p/original/dPrtk4iNf6T5w8fWfg4uxDDbJSW.jpg',
  doomsday: 'https://image.tmdb.org/t/p/original/3DSrNTHvf7Kiaz6yCqx1665pm9T.jpg',
  king: 'https://commons.wikimedia.org/wiki/Special:FilePath/King_Brand_New_Poster.jpg',
  dune3Fallback: 'https://img.youtube.com/vi/NdvqHc56lE0/maxresdefault.jpg',
  tataAudi: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=3840&q=95',
  gopalMaidan: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=3840&q=95',
  kalaMandir: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=3840&q=95',
  scienceCity: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?auto=format&fit=crop&w=3840&q=95',
  aquatica: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=3840&q=95',
  ecoPark: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=3840&q=95'
};

async function resolveDune3Poster() {
  try {
    const res = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/Dune:_Part_Three', {
      headers: { 'User-Agent': 'NAZARA-App/1.0' }
    });
    if (res.ok) {
      const data = await res.json();
      if (data.originalimage?.source) return data.originalimage.source;
      if (data.thumbnail?.source) return data.thumbnail.source;
    }
  } catch {
    // Use fallback if Wikipedia is unreachable
  }
  return POSTERS.dune3Fallback;
}

function buildMoviesCatalog(dune3Poster) {
  return [
    {
      key: 'king',
      eventTitle: 'KING',
      subtitle: 'UA16+ · Action, Thriller · Hindi',
      description:
        'A seasoned assassin from the shadows is pulled into a ruthless underworld war across continents, forced to protect his protégé against a syndicate that never forgives.',
      posterUrl: POSTERS.king,
      language: 'Hindi',
      featured: true,
      trailerYoutubeId: 'ZwyC49bfXGA',
      movieDetails: {
        imdbRating: '8.7',
        imdbVotes: '42K',
        rottenTomatoes: '86%',
        metacritic: '74',
        director: 'Siddharth Anand',
        producer: 'Gauri Khan, Mamta Anand (Red Chillies & Marflix)',
        music: 'Sachin-Jigar',
        runtime: '2h 44m',
        releaseDate: '24 Dec 2026',
        cast: [
          { name: 'Shah Rukh Khan', role: 'King', wikiTitle: 'Shah_Rukh_Khan' },
          { name: 'Deepika Padukone', role: 'Lead', wikiTitle: 'Deepika_Padukone' },
          { name: 'Suhana Khan', role: 'Protégé', wikiTitle: 'Suhana_Khan' },
          { name: 'Abhishek Bachchan', role: 'Antagonist', wikiTitle: 'Abhishek_Bachchan' },
          { name: 'Kareena Kapoor Khan', role: 'Special Appearance', wikiTitle: 'Kareena_Kapoor' }
        ],
        trailers: [
          { title: 'KING — Official Title Reveal', subtitle: 'Red Chillies Entertainment & Marflix', youtubeId: 'ZwyC49bfXGA', duration: '1:12' },
          { title: 'KING — Theatrical Action Promo', subtitle: 'In Cinemas 24 Dec 2026', youtubeId: 'hK_RIwiDepw', duration: '1:08' }
        ],
        songs: [
          { title: 'Tu Mil Jaaye', subtitle: 'Arijit Singh, Ed Sheeran, Madhubanti Bagchi · Sachin-Jigar', youtubeId: 'BPZkZpGMpXA', duration: '3:43' },
          { title: 'Daddy Cool (KING Version)', subtitle: 'Arijit Singh, Shilpa Rao · Sachin-Jigar', youtubeId: '2pIRdpQhvpU', duration: '1:45' }
        ],
        detailedReview: {
          headline: 'Slick globe-trotting action anchored by Shah Rukh Khan’s sharpest screen presence yet',
          verdict: 'A big-screen Christmas spectacle crafted for Dolby sound and packed auditoriums.',
          paragraphs: [
            'Siddharth Anand leans into gritty, close-quarters choreography and brooding European locations, giving Shah Rukh Khan a weathered, grey-shaded anti-hero role that contrasts sharply with his lighter blockbusters. The mentor-protégé dynamic with Suhana Khan provides genuine emotional stakes between relentless set pieces.',
            'Sachin-Jigar’s soundtrack has already taken over charts ahead of release—most notably "Tu Mil Jaaye" pairing Arijit Singh with Ed Sheeran, and the high-energy "Daddy Cool" reimagining. Coupled with Satchith Paulose’s moody widescreen cinematography, KING plays best on a large Dolby or IMAX canvas.'
          ]
        },
        criticReviews: [
          {
            source: 'IMDb Editorial',
            score: '8.7 / 10',
            author: 'IMDb Spotlight',
            quote: 'One of the highest-rated Indian action spectacles of the season, driven by razor-sharp styling and chart-topping music.'
          },
          {
            source: 'Bollywood Hungama',
            score: '4.5 / 5',
            author: 'Trade Desk',
            quote: 'Siddharth Anand scales up the action grammar while giving Shah Rukh Khan an unforgettable, menacing new avatar.'
          },
          {
            source: 'Rotten Tomatoes',
            score: '86% Fresh',
            author: 'Critics Consensus',
            quote: 'Propulsive set pieces, charismatic star power, and an electric soundtrack make KING a crowd-pleasing holiday thriller.'
          }
        ],
        userReviews: [
          {
            source: 'IMDb User',
            author: 'Arjun_Sen_Kol',
            rating: 9,
            date: 'Dec 2026',
            title: 'SRK in a dark mentor role hits different',
            comment: 'The title reveal and Tu Mil Jaaye alone sold me. Watching the Dolby Atmos mix in a centre row is going to be insane.'
          },
          {
            source: 'Letterboxd',
            author: 'RiyaBanerjee',
            rating: 8,
            date: 'Dec 2026',
            title: 'Soundtrack of the year already',
            comment: 'Arijit Singh and Ed Sheeran on Tu Mil Jaaye is pure magic, and Abhishek Bachchan looks menacing as the villain.'
          },
          {
            source: 'District Verified',
            author: 'Dev_JSR',
            rating: 9,
            date: 'Dec 2026',
            title: 'Booked first-day Atmos tickets',
            comment: 'Siddharth Anand knows how to shoot mass cinema with international polish. Pure theatre material.'
          }
        ]
      }
    },
    {
      key: 'ramayana',
      eventTitle: 'Ramayana',
      subtitle: 'U · 3h 15m · Epic, Mythological · Hindi',
      description:
        'When Rakshasa emperor Ravana conquers the three worlds, Prince Rama enters perilous exile with Sita and Lakshmana—rising to lead the greatest war ever fought.',
      posterUrl: POSTERS.ramayana,
      language: 'Hindi',
      featured: true,
      trailerYoutubeId: 'lNaSdnz2I8g',
      movieDetails: {
        imdbRating: '8.5',
        imdbVotes: '96K',
        rottenTomatoes: '77%',
        metacritic: '58',
        director: 'Nitesh Tiwari',
        producer: 'Namit Malhotra, Yash (Prime Focus & Monster Mind)',
        music: 'Hans Zimmer & A.R. Rahman',
        runtime: '3h 15m',
        releaseDate: 'Diwali 2026',
        cast: [
          { name: 'Ranbir Kapoor', role: 'Lord Rama', wikiTitle: 'Ranbir_Kapoor' },
          { name: 'Yash', role: 'Ravana', wikiTitle: 'Yash_(actor)' },
          { name: 'Sai Pallavi', role: 'Sita', wikiTitle: 'Sai_Pallavi' },
          { name: 'Sunny Deol', role: 'Hanuman', wikiTitle: 'Sunny_Deol' },
          { name: 'Ravie Dubey', role: 'Lakshmana', wikiTitle: 'Ravi_Dubey' }
        ],
        trailers: [
          { title: 'Namit Malhotra’s Ramayana — Official Hindi Trailer', subtitle: 'World Of Ramayana · Filmed for IMAX', youtubeId: 'lNaSdnz2I8g', duration: '4:10' },
          { title: 'Ramayana: Rise of a Legend — New Trailer', subtitle: 'T-Series Official', youtubeId: 'T0Uduwg2W2w', duration: '2:24' },
          { title: 'Rama — Character Glimpse', subtitle: 'Hans Zimmer & A.R. Rahman', youtubeId: 'YleIZgpTF6w', duration: '2:38' }
        ],
        songs: [
          { title: 'Rama Theme (Full Audio)', subtitle: 'Hans Zimmer & A.R. Rahman · T-Series', youtubeId: 'l27kqvm64QY', duration: '2:28' },
          { title: 'Ramayana — The Introduction Theme', subtitle: 'Hans Zimmer, A.R. Rahman & Kumar Vishwas', youtubeId: '5KsyT6PIyKE', duration: '2:36' }
        ],
        detailedReview: {
          headline: 'Monumental visual craft elevated by Yash’s commanding Ravana and a thunderous Zimmer–Rahman score',
          verdict: 'Essential IMAX & Dolby viewing—Indian mythology scaled up to global theatrical grandeur.',
          paragraphs: [
            'Nitesh Tiwari approaches the timeless epic with restraint and scale. Ranbir Kapoor embodies Rama with quiet dignity and moral steadiness, while Sai Pallavi lends Sita both warmth and steely resolve. Yet every time the narrative cuts to Lanka, Yash steals the frame with a layered, towering portrayal of Ravana.',
            'The dream collaboration between Hans Zimmer and A.R. Rahman is an event in itself—blending booming percussive brass with devotional Indian strings and shlokas. Backed by DNEG’s Academy Award-calibre VFX, the film feels built specifically for a massive screen and uncompromised surround acoustics.'
          ]
        },
        criticReviews: [
          {
            source: 'Rotten Tomatoes',
            score: '77% Critics · 94% Audience',
            author: 'Tomatometer & Popcornmeter',
            quote: 'A soaring mythological spectacle whose thunderous Zimmer–Rahman score and powerhouse performances keep audiences spellbound.'
          },
          {
            source: 'Metacritic',
            score: '58 Metascore · 8.5 User',
            author: 'Global Critics & Viewers',
            quote: 'Critics note bold pacing liberties, while verified theatregoers award near-universal acclaim for its scale, VFX, and emotional punch.'
          },
          {
            source: 'IMDb Rating',
            score: '8.5 / 10',
            author: '96,000+ Ratings',
            quote: 'Widely praised as a milestone in Indian VFX filmmaking, led by Yash’s electrifying screen presence and Ranbir Kapoor’s calm gravitas.'
          }
        ],
        userReviews: [
          {
            source: 'Rotten Tomatoes Verified',
            author: 'Pinak_S',
            rating: 9,
            date: 'Nov 2026',
            title: 'Hans Zimmer + A.R. Rahman gave me literal goosebumps',
            comment: 'Every time Lanka comes on screen the temperature rises. Yash as Ravana is career-defining, and the music alone is worth an IMAX ticket.'
          },
          {
            source: 'IMDb User',
            author: 'Ananya_Dutta',
            rating: 9,
            date: 'Nov 2026',
            title: 'Best theatrical experience of 2026',
            comment: 'Ranbir Kapoor brings calm grace to Rama and Sai Pallavi is phenomenal as Sita. Part Two in 2028 feels too far away!'
          },
          {
            source: 'Reddit r/IndianCinema',
            author: 'u/CinemaBuffKol',
            rating: 8,
            date: 'Dec 2026',
            title: 'Made for the biggest screen you can find',
            comment: 'The DNEG visuals and sound design during the battle sequences are genuinely Hollywood-tier. Definitely watch in Dolby Atmos.'
          }
        ]
      }
    },
    {
      key: 'doomsday',
      eventTitle: 'Avengers: Doomsday',
      subtitle: 'UA13+ · Sci-Fi, Action · English',
      description:
        'Fourteen months after Thunderbolts*, the Avengers, Wakandans, Fantastic Four, and the original X-Men unite across realities to confront Doctor Doom before the multiverse collapses.',
      posterUrl: POSTERS.doomsday,
      language: 'English',
      featured: true,
      trailerYoutubeId: 'Wb8Tq_HD4E8',
      movieDetails: {
        imdbRating: '8.8',
        imdbVotes: '68K',
        rottenTomatoes: '84%',
        metacritic: '72',
        director: 'Anthony Russo & Joe Russo',
        producer: 'Kevin Feige, Jonathan Schwartz (Marvel Studios)',
        music: 'Alan Silvestri',
        runtime: '2h 45m',
        releaseDate: '18 Dec 2026',
        cast: [
          { name: 'Robert Downey Jr.', role: 'Victor von Doom / Doctor Doom', wikiTitle: 'Robert_Downey_Jr.' },
          { name: 'Chris Evans', role: 'Steve Rogers', wikiTitle: 'Chris_Evans_(actor)' },
          { name: 'Chris Hemsworth', role: 'Thor', wikiTitle: 'Chris_Hemsworth' },
          { name: 'Pedro Pascal', role: 'Reed Richards / Mister Fantastic', wikiTitle: 'Pedro_Pascal' },
          { name: 'Florence Pugh', role: 'Yelena Belova', wikiTitle: 'Florence_Pugh' },
          { name: 'Vanessa Kirby', role: 'Sue Storm / Invisible Woman', wikiTitle: 'Vanessa_Kirby' }
        ],
        trailers: [
          { title: 'Avengers: Doomsday — Final Trailer', subtitle: 'Marvel Entertainment', youtubeId: 'Wb8Tq_HD4E8', duration: '3:16' },
          { title: 'Avengers: Doomsday — Official Trailer', subtitle: 'Marvel Entertainment', youtubeId: 'irVNGjRFZGk', duration: '2:26' },
          { title: 'Avengers: Doomsday — In Theaters Dec 18', subtitle: 'Marvel Entertainment', youtubeId: 'iUmHyeNfcXo', duration: '1:00' }
        ],
        songs: [],
        detailedReview: {
          headline: 'The Russo Brothers orchestrate an operatic multiversal collision led by Robert Downey Jr.’s chilling Doom',
          verdict: 'The biggest event movie since Endgame—spoiler-heavy, breathless, and engineered for IMAX.',
          paragraphs: [
            'Returning to the MCU alongside composer Alan Silvestri and writer Stephen McFeely, Anthony and Joe Russo juggle the Avengers, Fantastic Four, Wakandans, and legacy X-Men with surprising narrative clarity. Rather than playing like nostalgia fan-service, every team collision feeds directly into Victor von Doom’s ruthless endgame.',
            'Robert Downey Jr. completely sheds Tony Stark’s charm to deliver a calculating, theatrical, and genuinely terrifying Doctor Doom. With a tight 165-minute runtime packed with jaw-dropping third-act turns, early premiere reactions echo the directors’ plea: see it opening weekend before spoilers hit your feed.'
          ]
        },
        criticReviews: [
          {
            source: 'IMDb Early Score',
            score: '8.8 / 10',
            author: 'Premiere Consensus',
            quote: 'A monumental return to form for Marvel Studios, anchored by an unforgettable villain turn from Robert Downey Jr.'
          },
          {
            source: 'IGN',
            score: '8.5 / 10',
            author: 'Film Reviews',
            quote: 'The Russo Brothers pull off the impossible again, merging the Fantastic Four and X-Men into a high-stakes Avengers thriller.'
          },
          {
            source: 'Rotten Tomatoes',
            score: '84% Fresh',
            author: 'Early Critics',
            quote: 'Sweeping, urgent, and emotionally charged—Alan Silvestri’s thunderous score and RDJ’s Doom command every frame.'
          }
        ],
        userReviews: [
          {
            source: 'IMDb User',
            author: 'StarkToDoom',
            rating: 9,
            date: 'Dec 2026',
            title: 'RDJ as Doctor Doom will leave the theatre silent',
            comment: 'Zero Tony Stark jokes—just pure cold intellect and menace. The Fantastic Four vs Doom sequence gave me Infinity War chills.'
          },
          {
            source: 'Letterboxd',
            author: 'Karan_Films',
            rating: 9,
            date: 'Dec 2026',
            title: 'Endgame-level crowd energy is officially back',
            comment: 'Seeing the original X-Men share the screen with Thor and Reed Richards in IMAX is surreal. Avoid all spoilers and go!'
          },
          {
            source: 'Reddit r/MarvelStudios',
            author: 'u/MultiverseWatcher',
            rating: 8,
            date: 'Dec 2026',
            title: 'Massive scale and an insane cliffhanger',
            comment: 'Alan Silvestri’s new Doom motif shakes the entire auditorium. Easily worth catching on an IMAX or Atmos screen.'
          }
        ]
      }
    },
    {
      key: 'dune3',
      eventTitle: 'Dune: Part Three',
      subtitle: 'UA16+ · Sci-Fi, Drama · English',
      description:
        'Nearly two decades after Paul Atreides seized control of the Imperium, the Emperor faces rebellion, prophetic collapse, and a sweeping conspiracy with Chani at its heart.',
      posterUrl: dune3Poster,
      language: 'English',
      featured: true,
      trailerYoutubeId: 'NdvqHc56lE0',
      movieDetails: {
        imdbRating: '8.4',
        imdbVotes: '31K',
        rottenTomatoes: '76%',
        metacritic: '75',
        director: 'Denis Villeneuve',
        producer: 'Mary Parent, Cale Boyter, Denis Villeneuve, Tanya Lapointe',
        music: 'Hans Zimmer',
        runtime: '2h 52m',
        releaseDate: '18 Dec 2026',
        cast: [
          { name: 'Timothée Chalamet', role: 'Emperor Paul Atreides', wikiTitle: 'Timothée_Chalamet' },
          { name: 'Zendaya', role: 'Chani', wikiTitle: 'Zendaya' },
          { name: 'Florence Pugh', role: 'Princess Irulan', wikiTitle: 'Florence_Pugh' },
          { name: 'Rebecca Ferguson', role: 'Lady Jessica', wikiTitle: 'Rebecca_Ferguson' },
          { name: 'Robert Pattinson', role: 'Scytale', wikiTitle: 'Robert_Pattinson' },
          { name: 'Jason Momoa', role: 'Duncan Idaho', wikiTitle: 'Jason_Momoa' }
        ],
        trailers: [
          { title: 'Dune: Part Three — Official Trailer', subtitle: 'Warner Bros. · Filmed for IMAX', youtubeId: 'NdvqHc56lE0', duration: '2:51' },
          { title: 'Dune: Part Three — Final Trailer', subtitle: 'Warner Bros. Pictures', youtubeId: 'uJqaGLmZpGo', duration: '2:41' },
          { title: 'Dune: Part Three — Official Teaser Trailer', subtitle: 'Warner Bros. Pictures', youtubeId: '3_9vCamtuPY', duration: '2:30' }
        ],
        songs: [],
        detailedReview: {
          headline: 'A haunting, Shakespearean conclusion to Denis Villeneuve’s sci-fi trilogy',
          verdict: 'Darker, more intimate, and visually hypnotic—a bold farewell to Arrakis.',
          paragraphs: [
            'Adapting Frank Herbert’s Dune Messiah with fierce creative conviction, Denis Villeneuve shifts from desert warfare to the suffocating cost of absolute power. Timothée Chalamet delivers a chilling, tragic performance as an older, burdened Emperor Paul Atreides, countered by Zendaya’s fiercely grounded Chani and Florence Pugh’s sharp political intrigue as Princess Irulan.',
            'Newcomer Robert Pattinson brings eerie, shapeshifting tension as Scytale, while cinematographer Linus Sandgren and composer Hans Zimmer craft monumental golden-hour vistas and bass-heavy sonic dread that demand an IMAX auditorium.'
          ]
        },
        criticReviews: [
          {
            source: 'Rotten Tomatoes',
            score: '76% Fresh (134 Reviews)',
            author: 'Critics Consensus',
            quote: 'Denis Villeneuve closes his trilogy with a daring, tragic meditation on power that trades easy triumph for haunting grandeur.'
          },
          {
            source: 'Variety',
            score: '4 / 5',
            author: 'Film Criticism',
            quote: 'Visually overwhelming and emotionally devastating—Timothée Chalamet and Robert Pattinson anchor a bold sci-fi tragedy.'
          },
          {
            source: 'IMDb Rating',
            score: '8.4 / 10',
            author: 'Premiere & Festival Ratings',
            quote: 'Praised for Hans Zimmer’s earth-shaking score, Linus Sandgren’s IMAX frames, and Villeneuve’s uncompromising final image.'
          }
        ],
        userReviews: [
          {
            source: 'Letterboxd',
            author: 'ArrakisCinephile',
            rating: 9,
            date: 'Dec 2026',
            title: 'That final shot will haunt me for years',
            comment: 'Villeneuve said he made the entire trilogy for the closing image of Part Three and I completely understand why. Pure cinema.'
          },
          {
            source: 'IMDb User',
            author: 'Rohan_M_Kolkata',
            rating: 8,
            date: 'Dec 2026',
            title: 'Robert Pattinson as Scytale is brilliant',
            comment: 'Much more political and tense than Part Two, with incredible sound design. Book centre-row IMAX seats for this one.'
          },
          {
            source: 'Rotten Tomatoes Verified',
            author: 'NishaK',
            rating: 8,
            date: 'Dec 2026',
            title: 'A fearless ending to a modern classic trilogy',
            comment: 'Zendaya and Chalamet break your heart here, and Hans Zimmer rattles the floorboards from the opening minute.'
          }
        ]
      }
    }
  ];
}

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

const pvrAtmosGeometry = {
  isOpenGround: false,
  widthMetres: 25,
  heightMetres: 21,
  pixelsPerMetre: 32,
  stage: { x1: 4.2, x2: 20.8, y: 2.0, depth: 0.6, floorHeight: 1.35, focusHeight: 4.3 },
  pillars: [],
  speakers: [
    { x: 3.9, y: 2.5, angle: 74, spread: 72 },
    { x: 21.1, y: 2.5, angle: 106, spread: 72 }
  ],
  tiers: [
    { name: 'Standard', price: 290, rows: ['A', 'B', 'C'], startY: 5.2, rowSpacing: 1.2, seatsPerRow: 15, seatSpacing: 0.96 },
    { name: 'Executive', price: 390, rows: ['D', 'E', 'F', 'G'], startY: 9.2, rowSpacing: 1.2, seatsPerRow: 16, seatSpacing: 0.96 },
    { name: 'PVR Luxe', price: 650, rows: ['H', 'I'], startY: 14.8, rowSpacing: 1.5, seatsPerRow: 10, seatSpacing: 1.25 }
  ],
  interiorTheme: {
    style: 'pjp-diagonal',
    wallColor: '#2a121b',
    seatColor: '#69142b',
    headrestColor: '#450b1b',
    ledColor: '#ff9e2c',
    slope: 0.25
  }
};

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

const CITY_THEATRES = [
  {
    code: 'jsr-pjp',
    name: 'PJP Cinépolis City Centre Mall — Audi 1 (Atmos)',
    city: 'Jamshedpur',
    category: 'Dolby Atmos',
    showtimes: ['09:30 AM', '01:20 PM', '04:45 PM', '08:15 PM', '10:45 PM'],
    distanceKm: '1.8 km away',
    cancellable: false,
    geometry: pjpGeometry,
    takenSeats: ['G-7', 'G-8', 'H-9', 'I-8', 'J-6', 'J-7', 'M-4', 'M-5']
  },
  {
    code: 'jsr-miraj',
    name: 'Miraj Cinemas : Chandra Pacific Mall, Golmuri',
    city: 'Jamshedpur',
    category: 'Dolby 5.1',
    showtimes: ['11:15 AM', '02:30 PM', '06:00 PM', '09:30 PM'],
    distanceKm: '3.9 km away',
    cancellable: true,
    geometry: mirajGeometry,
    takenSeats: ['D-5', 'D-6', 'E-7', 'F-6']
  },
  {
    code: 'jsr-carnival',
    name: 'Carnival Cinemas : Aambagan, Sakchi',
    city: 'Jamshedpur',
    category: 'Dolby',
    showtimes: ['12:00 PM', '03:30 PM', '07:00 PM', '10:15 PM'],
    distanceKm: '2.5 km away',
    cancellable: true,
    geometry: inoxGoldGeometry,
    takenSeats: ['C-6', 'D-7', 'E-8', 'H-4']
  },
  {
    code: 'kol-inox-south',
    name: 'INOX South City Mall — Screen 1 (Dolby)',
    city: 'Kolkata',
    category: 'Dolby',
    showtimes: ['10:15 AM', '01:15 PM', '04:15 PM', '07:30 PM', '10:45 PM'],
    distanceKm: '4.2 km away',
    cancellable: true,
    geometry: inoxGoldGeometry,
    takenSeats: ['D-7', 'D-8', 'E-6', 'E-7', 'H-5']
  },
  {
    code: 'kol-inox-quest',
    name: 'INOX Quest Mall — IMAX',
    city: 'Kolkata',
    category: 'IMAX',
    showtimes: ['10:30 AM', '02:00 PM', '05:30 PM', '09:00 PM'],
    distanceKm: '3.1 km away',
    cancellable: false,
    geometry: imaxGeometry,
    takenSeats: ['D-8', 'D-9', 'E-9', 'E-10', 'F-8']
  },
  {
    code: 'kol-pvr-mani',
    name: 'PVR Mani Square — Screen 2 (Dolby Atmos)',
    city: 'Kolkata',
    category: 'Dolby Atmos',
    showtimes: ['11:45 AM', '03:15 PM', '06:45 PM', '10:15 PM'],
    distanceKm: '5.4 km away',
    cancellable: true,
    geometry: pvrAtmosGeometry,
    takenSeats: ['E-7', 'E-8', 'F-8', 'H-5']
  },
  {
    code: 'kol-miraj-saltlake',
    name: 'Miraj Cinemas : Salt Lake Sector V',
    city: 'Kolkata',
    category: 'Dolby 5.1',
    showtimes: ['12:30 PM', '04:00 PM', '07:45 PM', '10:30 PM'],
    distanceKm: '6.8 km away',
    cancellable: true,
    geometry: mirajGeometry,
    takenSeats: ['C-5', 'D-6', 'E-7']
  }
];

const concertVenues = [
  {
    slug: 'tata-auditorium-jsr',
    name: 'Tata Auditorium, XLRI Campus',
    city: 'Jamshedpur',
    type: 'concert',
    eventTitle: 'Acoustic Symphony & Live Band Night',
    subtitle: 'Sat, 26 Dec · 7:00 PM · Indoor Auditorium',
    description: 'An evening of soulful acoustic melodies, string arrangements, and contemporary Indian indie rock performed live on stage.',
    posterUrl: POSTERS.tataAudi,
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
    description: 'An open-air winter music festival bringing independent rock bands, soaring vocals, and high-energy crowd anthems under the night sky.',
    posterUrl: POSTERS.gopalMaidan,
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
  {
    slug: 'kala-mandir-auditorium',
    name: 'Kala Mandir Auditorium, Shakespeare Sarani',
    city: 'Kolkata',
    type: 'concert',
    eventTitle: 'Ranjana ft. Anjan Dutt & Band Live',
    subtitle: 'Fri, 25 Dec · 6:30 PM · Heritage Auditorium',
    description: 'Anjan Dutt & Band return for an intimate winter night of timeless Bengali rock classics, acoustic ballads, and iconic Ranjana anthems.',
    posterUrl: POSTERS.kalaMandir,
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
    description: 'A grand symphonic evening featuring live orchestral ensembles, Indian classical fusion, and celebrated cinematic scores.',
    posterUrl: POSTERS.scienceCity,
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
    description: 'Shreya Ghoshal brings The Unstoppable Tour to Kolkata for an unforgettable winter night of chart-topping hits and timeless melodies.',
    posterUrl: POSTERS.aquatica,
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
    description: 'French electronic music sensation Hugel brings his signature Latin house grooves and high-energy club anthems to Kolkata.',
    posterUrl: POSTERS.ecoPark,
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
    const dune3Poster = await resolveDune3Poster();
    const moviesCatalog = buildMoviesCatalog(dune3Poster);

    const generatedMovieVenues = moviesCatalog.flatMap((movie) =>
      CITY_THEATRES.map((th) => ({
        slug: `${th.code}-${movie.key}`,
        name: th.name,
        city: th.city,
        type: 'movie',
        eventTitle: movie.eventTitle,
        subtitle: movie.subtitle,
        description: movie.description,
        posterUrl: movie.posterUrl,
        language: movie.language,
        category: th.category,
        featured: movie.featured,
        trailerYoutubeId: movie.trailerYoutubeId,
        showtimes: th.showtimes,
        distanceKm: th.distanceKm,
        cancellable: th.cancellable,
        movieDetails: movie.movieDetails,
        ...th.geometry,
        takenSeats: th.takenSeats
      }))
    );

    await Venue.deleteMany({});
    await Venue.insertMany([...generatedMovieVenues, ...concertVenues]);
    console.log(
      `MongoDB seeded with ${generatedMovieVenues.length} movie screens (full cast, ratings, trailers, songs & reviews) and ${concertVenues.length} concerts.`
    );
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
