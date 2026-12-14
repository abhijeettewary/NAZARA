export function initHeaderAuth() {
  const authBtn = document.getElementById('authAction');
  if (!authBtn) return;

  try {
    const saved = JSON.parse(localStorage.getItem('nazara_user') || 'null');
    if (saved && saved.name && !saved.guest) {
      authBtn.textContent = `${saved.name} · Sign out`;
      authBtn.addEventListener('click', () => localStorage.removeItem('nazara_user'));
    } else {
      authBtn.textContent = 'Login / Sign up';
    }
  } catch {
    authBtn.textContent = 'Login / Sign up';
  }
}

export function getMinPrice(venue) {
  if (!venue.tiers || !venue.tiers.length) return 0;
  return Math.min(...venue.tiers.map((t) => t.price));
}

export function getEventLink(venue) {
  if (venue.type === 'movie') {
    return `/showtimes.html?event=${encodeURIComponent(venue.eventTitle)}&city=${encodeURIComponent(venue.city)}`;
  }
  return `/booking.html?venue=${encodeURIComponent(venue.slug)}`;
}

export function uniqueByEvent(venues) {
  const map = new Map();
  for (const v of venues) {
    const key = `${v.type}:${v.eventTitle.toLowerCase()}`;
    if (!map.has(key)) {
      map.set(key, { ...v, venueCount: 1 });
    } else {
      map.get(key).venueCount += 1;
    }
  }
  return [...map.values()];
}

export function createHeroCarousel() {
  const carousel = document.getElementById('heroCarousel');
  if (!carousel) return { setSlides: () => {} };

  const backdrop = document.getElementById('heroBackdrop');
  const badge = document.getElementById('heroBadge');
  const title = document.getElementById('heroTitle');
  const meta = document.getElementById('heroMeta');
  const desc = document.getElementById('heroDesc');
  const bookBtn = document.getElementById('heroBookBtn');
  const price = document.getElementById('heroPrice');
  const poster = document.getElementById('heroPoster');
  const dots = document.getElementById('heroDots');

  let slides = [];
  let idx = 0;
  let timer = null;
  let touchStartX = 0;

  function render(nextIdx) {
    if (!slides.length) {
      carousel.style.display = 'none';
      return;
    }
    carousel.style.display = 'block';
    idx = (nextIdx + slides.length) % slides.length;
    const v = slides[idx];

    backdrop.style.backgroundImage = `url('${v.posterUrl}')`;
    badge.textContent = v.type === 'movie' ? `Featured Movie · ${v.city}` : `Featured Concert · ${v.city}`;
    title.textContent = v.eventTitle;
    meta.textContent = v.subtitle;
    desc.textContent = v.description;
    bookBtn.href = getEventLink(v);
    bookBtn.textContent = 'Book now';
    price.textContent = `₹${getMinPrice(v).toLocaleString('en-IN')} onwards`;
    poster.referrerPolicy = 'no-referrer';
    poster.src = v.posterUrl;
    poster.alt = v.eventTitle;

    dots.innerHTML = slides
      .map((_, i) => `<button class="hero-dot ${i === idx ? 'is-active' : ''}" type="button" data-i="${i}" aria-label="Slide ${i + 1}"></button>`)
      .join('');
  }

  function resetTimer() {
    clearInterval(timer);
    if (slides.length > 1) {
      timer = setInterval(() => render(idx + 1), 5000);
    }
  }

  document.getElementById('heroPrev')?.addEventListener('click', () => {
    render(idx - 1);
    resetTimer();
  });
  document.getElementById('heroNext')?.addEventListener('click', () => {
    render(idx + 1);
    resetTimer();
  });
  dots?.addEventListener('click', (e) => {
    const btn = e.target.closest('.hero-dot');
    if (btn) {
      render(Number(btn.dataset.i));
      resetTimer();
    }
  });

  // Mobile touch swipe left/right on hero carousel
  carousel.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
    },
    { passive: true }
  );
  carousel.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45 && slides.length > 1) {
        render(dx < 0 ? idx + 1 : idx - 1);
        resetTimer();
      }
    },
    { passive: true }
  );

  return {
    setSlides(items) {
      slides = items;
      render(0);
      resetTimer();
    }
  };
}

export async function fetchCities() {
  const res = await fetch('/api/venues/cities');
  if (!res.ok) throw new Error('Could not load available locations.');
  return res.json();
}

export async function fetchVenuesByCity(city, type = '') {
  const params = new URLSearchParams();
  if (city) params.set('city', city);
  if (type) params.set('type', type);
  const res = await fetch(`/api/venues?${params.toString()}`);
  if (!res.ok) throw new Error('Could not load shows for this location.');
  return res.json();
}

export async function initLocationSystem(onCitySelected) {
  const locBtn = document.getElementById('locationBtn');
  const locCityLabel = document.getElementById('locCityLabel');
  const modal = document.getElementById('locationModal');
  const cityListEl = document.getElementById('cityList');
  const detectBtn = document.getElementById('detectLocBtn');
  const locStatus = document.getElementById('locStatus');
  const closeLocBtn = document.getElementById('closeLocBtn');

  let availableCities = [];
  try {
    availableCities = await fetchCities();
  } catch (err) {
    if (locStatus) locStatus.textContent = err.message;
  }

  function applyCity(city) {
    localStorage.setItem('nazara_city', city);
    if (locCityLabel) locCityLabel.textContent = city;
    if (modal?.open) modal.close();
    onCitySelected(city);
  }

  function renderCityButtons() {
    const current = localStorage.getItem('nazara_city') || '';
    if (!availableCities.length) {
      cityListEl.innerHTML = '<p style="margin:0;color:#5a5f70;">No cities found in database. Run node server/seed.js.</p>';
      return;
    }
    cityListEl.innerHTML = availableCities
      .map(
        (city) => `
        <button type="button" class="city-option ${city.toLowerCase() === current.toLowerCase() ? 'is-selected' : ''}" data-city="${city}">
          ${city}
        </button>`
      )
      .join('');
  }

  cityListEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('.city-option');
    if (btn) applyCity(btn.dataset.city);
  });

  detectBtn?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      locStatus.textContent = 'Geolocation not supported. Please pick a city below.';
      return;
    }
    locStatus.textContent = 'Detecting your location…';
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          const detected =
            data.address?.city ||
            data.address?.town ||
            data.address?.state_district ||
            data.address?.county ||
            '';

          const match = availableCities.find(
            (c) =>
              detected.toLowerCase().includes(c.toLowerCase()) ||
              c.toLowerCase().includes(detected.toLowerCase())
          );

          if (match) {
            locStatus.textContent = `Detected ${match}.`;
            applyCity(match);
          } else {
            locStatus.textContent = detected
              ? `Detected "${detected}". Please choose an available city below.`
              : 'Could not match your city. Please pick a city below.';
          }
        } catch {
          locStatus.textContent = 'Location lookup failed. Please select a city below.';
        }
      },
      () => {
        locStatus.textContent = 'Location permission denied. Please choose a city below.';
      }
    );
  });

  locBtn?.addEventListener('click', () => {
    locStatus.textContent = '';
    renderCityButtons();
    closeLocBtn.style.display = localStorage.getItem('nazara_city') ? 'inline-flex' : 'none';
    modal.showModal();
  });

  closeLocBtn?.addEventListener('click', () => {
    if (localStorage.getItem('nazara_city')) modal.close();
  });

  const savedCity = localStorage.getItem('nazara_city');
  const validSaved = availableCities.find(
    (c) => savedCity && c.toLowerCase() === savedCity.toLowerCase()
  );

  if (validSaved) {
    applyCity(validSaved);
  } else if (modal) {
    renderCityButtons();
    closeLocBtn.style.display = 'none';
    modal.showModal();
  }
}
