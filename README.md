<div align="center">

<!-- Diagonal Architectural Slice Header (scaleIn animation) -->
<img src="https://capsule-render.vercel.app/api?type=slice&color=0:151720,45:0b4747,100:0d6e6e&height=215&section=header&text=N%20A%20Z%20A%20R%20A&fontSize=60&fontColor=f6c873&fontAlignY=34&desc=See%20Your%20Seat%20Before%20You%20Pay&descSize=17&descAlignY=56&descColor=f3efe6&animation=scaleIn" width="100%" alt="NAZARA Header Banner" />

<!-- Kinetic Display Strip (Syne font) -->
<a href="https://github.com/abhijeettewary">
  <img src="https://readme-typing-svg.demolab.com?font=Syne&weight=700&size=18&duration=2500&pause=1200&color=0D6E6E&center=true&vCenter=true&width=760&height=44&lines=3D+EYE-LEVEL+AUDITORIUM+PREVIEWS;25-RAY+SIGHTLINE+GEOMETRY;LIVE+WEB+AUDIO+SPATIAL+ACOUSTICS;ATOMIC+SEAT+LOCKING+%26+QR+E-PASSES" alt="NAZARA Highlights" />
</a>

<br />

<!-- Theme-Matched Flat-Square Badges -->
<p>
  <img src="https://img.shields.io/badge/Node.js-Express-0d6e6e?style=flat-square&logo=nodedotjs&logoColor=f6c873" alt="Node.js & Express" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-0b4747?style=flat-square&logo=mongodb&logoColor=f6c873" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/Three.js-3D%20Engine-151720?style=flat-square&logo=threedotjs&logoColor=f6c873" alt="Three.js" />
  <img src="https://img.shields.io/badge/Web%20Audio-Spatial%20DSP-0d6e6e?style=flat-square&logo=webaudio&logoColor=f3efe6" alt="Web Audio API" />
  <img src="https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-0b4747?style=flat-square&logo=jsonwebtokens&logoColor=f6c873" alt="JWT & bcrypt" />
  <img src="https://img.shields.io/badge/Status-Work%20in%20Progress-e2855e?style=flat-square" alt="Work in Progress" />
</p>

<p>
  <a href="#overview">Overview</a> ·
  <a href="#visual-identity--theme">Theme</a> ·
  <a href="#key-features">Features</a> ·
  <a href="#system-architecture">Architecture</a> ·
  <a href="#api-reference">API</a> ·
  <a href="#project-structure">Structure</a> ·
  <a href="#status">Status</a>
</p>

</div>

---

## Overview

**NAZARA** (*"See your seat before you pay"*) is a full-stack movie, theatre, and live-concert ticket booking platform built to replace guesswork on flat seating charts with real room geometry and acoustics.

Users can step inside the exact auditorium at eye level in interactive 3D, inspect **25-ray sightlines** around architectural pillars, and audition **real-time spatial acoustics** (stereo balance, frequency clarity, loudness, and hall reverb) across every seat. The booking pipeline combines city-aware show discovery, rich movie detail pages, **bcrypt + JWT authentication**, **5-minute atomic MongoDB seat locking**, and **downloadable QR e-passes**.

---

## Visual Identity & Theme

NAZARA pairs a warm light architectural interface with a dark cinema viewport dedicated exclusively to 3D auditorium immersion:

| Token | Hex | Usage |
| :--- | :--- | :--- |
| **Warm Alabaster** | `#f3efe6` / `#fbf9f4` | Primary page canvas and elevated card surfaces |
| **Peacock Teal** | `#0d6e6e` | Primary CTAs, active tabs, selected seats, and focus accents |
| **Deep Teal** | `#0b4747` | Navigation accents, QR e-pass header, and site-wide footer |
| **Champagne Gold & Copper** | `#f6c873` / `#e2855e` | Curved screen wordmark, highlights, and rating accents |
| **Cinema Obsidian** | `#151720` | Typography ink and dedicated dark 3D preview modal |

---

## Key Features

### 1. 3D Cinematic Sign-In (`index.html`)
* **Slow-Blink Dual-Venue Showcase**: Interactive Three.js landing canvas transitioning via a smooth eyelid blink between a geometric red-and-black movie theatre (with a backlit curved NAZARA screen) and a coffered-wood live event auditorium.
* **Cinematic Camera Paths**: Multi-axis crane and dolly sweeps paired with drag-to-look support on desktop and mobile.

### 2. City-Aware Discovery & Movie Explorer (`des.html`, `movies.html`, `concerts.html`, `showtimes.html`, `movie-detail.html`)
* **Smart Location Picker**: Reverse-geocoded geolocation alongside manual city selection.
* **Swipeable Hero & Filters**: Touch-swipeable featured carousel, live search, and language/category filtering.
* **Rich Movie Pages**: Two-column showtime headers with IMDb ratings, embedded official trailers and songs, dynamically loaded cast portraits, critic quotes, and user reviews.

### 3. Interactive 2D/3D Seat & Spatial Sound Studio (`booking.html`)
* **Seat Preview Mode**: 25-ray geometric sightline engine computing pillar obstructions, screen-in-frame percentage, viewing angles, and a live 2D architectural POV.
* **Eye-Level 3D Preview**: Double-click any seat on desktop (or tap **3D View** on mobile) to enter the dark 3D auditorium at exact seat coordinates.
* **Sound Mode**: Hall-wide acoustic heatmap backed by a real-time Web Audio DSP graph (`StereoPannerNode`, `BiquadFilterNode`, `ConvolverNode`, and distance gain) that shifts sound dynamically as you move between seats.
* **Open-Ground Concerts & Mobile Touch**: Automatic pass-tier selector for standing events, plus pinch-to-zoom, pan, and `100dvh` responsive layouts.

### 4. Atomic Seat Locking, Checkout & QR Ticketing (`checkout.html`, `ticket.html`, `my-tickets.html`)
* **5-Minute Seat Holds**: Time-boxed MongoDB locks with a live countdown timer and real-time lock visibility for other buyers.
* **Double-Booking Protection**: Atomic confirmation via MongoDB `$nin` and `$addToSet` prevents race-condition conflicts.
* **QR E-Passes & Ticket Wallet**: Unique `NZR-XXXXXX` codes, scannable Peacock Teal QR passes, PNG ticket export, print/PDF support, and a personal **My Tickets** page.

### 5. Authentication & Authorization
* **JWT + bcrypt**: Passwords hashed with `bcryptjs` and authenticated via 7-day signed JWT Bearer tokens.
* **Ownership & Role Checks**: Guests can browse freely and sign in to book; every hold, confirmation, and ticket endpoint enforces `userId` ownership (IDOR protection) alongside role-based access control (`requireRole('admin')`).

---

## System Architecture

**Request Flow:** `Browser Client` → `Express REST API (JWT + RBAC Middleware)` → `MongoDB Atlas`

| Layer | Components | Responsibility |
| :--- | :--- | :--- |
| **Frontend** | Vanilla JS, Three.js, HTML5 Canvas, Web Audio API | 3D auditorium rendering, 25-ray sightline math, spatial sound DSP, checkout timer, and QR e-pass rendering |
| **Backend** | Node.js, Express, `bcryptjs`, `jsonwebtoken` | REST endpoints (`/api/auth`, `/api/venues`, `/api/bookings`), token verification, ownership guards, and atomic seat locking |
| **Database** | MongoDB Atlas (Mongoose) | Persistent storage for `Users`, `Venues` (geometry + `takenSeats`), and `Bookings` (active 5-min holds + confirmed tickets) |

---

## API Reference

### Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Registers a user with hashed password and returns a JWT |
| `POST` | `/api/auth/login` | Public | Validates credentials and issues a signed JWT |
| `GET` | `/api/auth/me` | Authenticated | Verifies session token and returns user profile |

### Venues (`/api/venues`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/venues/cities` | Public | Returns available cities |
| `GET` | `/api/venues?city=&type=` | Public | Filters movies, theatres, and concerts by city and type |
| `GET` | `/api/venues/:slug` | Public | Returns room geometry, tiers, pillars, speakers, and `takenSeats` |

### Bookings & Ticketing (`/api/bookings`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bookings/locks` | Public | Lists currently held seat IDs for a venue and showtime |
| `POST` | `/api/bookings/lock` | Authenticated | Places a 5-minute hold on 1–8 seats or passes |
| `GET` | `/api/bookings/lock/:id` | Owner / Admin | Loads an active checkout hold session |
| `POST` | `/api/bookings/release` | Owner / Admin | Releases an active hold |
| `POST` | `/api/bookings/confirm` | Owner / Admin | Atomically confirms seats and issues a QR e-pass |
| `GET` | `/api/bookings/my-tickets` | Authenticated | Returns confirmed bookings for the signed-in user |
| `GET` | `/api/bookings/ticket/:code` | Owner / Admin | Retrieves a confirmed e-ticket by booking code |
| `GET` | `/api/bookings/admin/all` | Admin Only | Lists recent confirmed bookings across all venues |

---

## Project Structure

```text
NAZARA/
├── public/
│   ├── css/
│   │   ├── style.css            # Design tokens & 3D split auth layout
│   │   ├── discover.css         # Peacock Teal discovery, detail & footer styles
│   │   └── studio.css           # Light seat studio & dark 3D modal styles
│   ├── js/
│   │   ├── authClient.js        # JWT storage, authFetch & redirect guards
│   │   ├── authCinema3d.js      # 3D dual-venue slow-blink showcase
│   │   ├── discoverCommon.js    # Header auth, geolocation & swipe carousel
│   │   ├── canvasEngine.js      # 2D seat map, 25-ray sightlines & pinch zoom
│   │   ├── seat3dPreview.js     # Eye-level 3D auditorium seat viewer
│   │   └── spatialAudio.js      # Real-time Web Audio spatial acoustics
│   ├── index.html               # Sign In / Create Account with 3D cinema hall
│   ├── des.html                 # Main discovery hub
│   ├── movies.html              # Movies catalog
│   ├── concerts.html            # Concerts & events catalog
│   ├── showtimes.html           # Movie overview & theatre showtime selector
│   ├── movie-detail.html        # Trailers, songs, cast photos & reviews
│   ├── booking.html             # Seat Preview & Spatial Sound Studio
│   ├── checkout.html            # 5-minute hold countdown & payment flow
│   ├── ticket.html              # Confirmed QR e-pass with PNG download
│   └── my-tickets.html          # Authenticated ticket wallet
└── server/
    ├── middleware/auth.js       # JWT verification & role authorization
    ├── models/                  # User.js, Venue.js, Booking.js
    ├── routes/                  # auth.js, bookings.js
    ├── index.js                 # Express server entry point
    └── seed.js                  # Database seeder
```

---

## Status

> **Work is currently going on in this website.** New updates, refinements, and improvements are actively in progress.

---

<div align="center">

<p>Designed & Built by <strong>Abhijeet Tewary</strong></p>

<!-- Diagonal Architectural Slice Footer (twinkling animation) -->
<img src="https://capsule-render.vercel.app/api?type=slice&color=0:0d6e6e,55:0b4747,100:151720&height=110&section=footer&animation=twinkling" width="100%" alt="NAZARA Footer Banner" />

</div>
