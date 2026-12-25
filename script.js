// 1. Generate twinkling background stars
const starsContainer = document.getElementById('stars');
for (let i = 0; i < 45; i++) {
  const star = document.createElement('div');
  star.className = 'star';
  const size = Math.random() * 2.5 + 1;
  star.style.width = `${size}px`;
  star.style.height = `${size}px`;
  star.style.top = `${Math.random() * 100}%`;
  star.style.left = `${Math.random() * 100}%`;
  star.style.setProperty('--dur', `${Math.random() * 3 + 2}s`);
  starsContainer?.appendChild(star);
}

// Film grain texture via offscreen canvas (avoids SVG data-URI quirks)
const grainEl = document.querySelector('.film-grain');
if (grainEl) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(c.width, c.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainEl.style.backgroundImage = `url(${c.toDataURL('image/png')})`;
  grainEl.style.backgroundSize = '160px 160px';
}


// 2. Load Letters dynamically from the /letters/ folder
const letterMeta = [
  { file: 'letters/letter1.txt', title: 'Letter I — Our Chemical Romance', signature: '— Always yours' },
  { file: 'letters/letter2.txt', title: 'Letter II — Lighter', signature: '— Still yours' },
  { file: 'letters/letter3.txt', title: 'Letter III — Hell of a Knight', signature: '— Goodnight Baby' },
  { file: 'letters/letter4.txt', title: 'Letter IV — Looking Ahead', signature: '— Forever' },
];

const envelopes = document.querySelectorAll('.envelope');
const letterModal = document.getElementById('letter-modal');
const closeLetter = document.getElementById('close-letter');
const letterTitle = document.getElementById('letter-title');
const letterBody = document.getElementById('letter-body');
const letterSignature = document.getElementById('letter-signature');

// 3. Polaroid Zoom Modal
const polaroids = document.querySelectorAll('.polaroid');
const photoModal = document.getElementById('photo-modal');
const photoZoom = photoModal?.querySelector('.photo-zoom') || null;
const closePhoto = document.getElementById('close-photo');
const zoomImg = document.getElementById('zoom-img');
const zoomCaption = document.getElementById('zoom-caption');
const frameClasses = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];

function closeLetterModal() {
  letterModal?.classList.remove('open');
}

function closePhotoModal() {
  photoModal?.classList.remove('open');
  photoZoom?.classList.remove(...frameClasses);
}

function closeAllModals() {
  closeLetterModal();
  closePhotoModal();
}

envelopes.forEach((env) => {
  const open = async () => {
    const info = letterMeta[Number(env.dataset.letter)];
    if (!info || !letterModal) return;

    closePhotoModal();
    if (letterTitle) letterTitle.textContent = info.title;
    if (letterSignature) letterSignature.textContent = info.signature;
    if (letterBody) letterBody.textContent = 'Opening letter...';
    letterModal.classList.add('open');

    try {
      const response = await fetch(`${info.file}?t=${Date.now()}`);
      if (!response.ok) throw new Error('File not found');
      const text = await response.text();
      if (letterBody) letterBody.textContent = text.trim() || 'This letter is still blank.';
    } catch (err) {
      if (letterBody) {
        letterBody.textContent = `Could not load "${info.file}". Make sure the file exists and you're running a local server (e.g., Live Server).`;
      }
      console.warn(err);
    }
  };

  env.addEventListener('click', open);
  env.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });
});

polaroids.forEach((card) => {
  card.addEventListener('click', () => {
    if (!photoModal || !zoomImg) return;
    closeLetterModal();

    const img = card.querySelector('img');
    if (img) {
      zoomImg.src = img.currentSrc || img.src;
      zoomImg.alt = img.alt;
    }
    if (zoomCaption) {
      zoomCaption.textContent = card.dataset.caption || '';
    }

    if (photoZoom) {
      photoZoom.classList.remove(...frameClasses);
      const matchedFrame = frameClasses.find((cls) => card.classList.contains(cls));
      if (matchedFrame) {
        photoZoom.classList.add(matchedFrame);
      }
    }

    photoModal.classList.add('open');
  });
});

closeLetter?.addEventListener('click', (e) => {
  e.stopPropagation();
  closeLetterModal();
});

closePhoto?.addEventListener('click', (e) => {
  e.stopPropagation();
  closePhotoModal();
});

letterModal?.addEventListener('click', (e) => {
  if (e.target === letterModal) closeLetterModal();
});

photoModal?.addEventListener('click', (e) => {
  if (e.target === photoModal) closePhotoModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllModals();
});

// 4. Auto-play Vinyl Music Player (Night & Day tracks) + Beat Reactivity
const playToggle = document.getElementById('play-toggle');
const nightMusic = document.getElementById('night-music');
const dayMusic = document.getElementById('day-music');
const trackLabel = document.getElementById('track-label');

let audioCtx;
let analyser;
let dataArray;
let rafId;
const hookedAudio = new WeakSet();

function getActiveAudio() {
  return document.body.classList.contains('day-mode') ? dayMusic : nightMusic;
}

function setupBeatVisualizer(audioEl) {
  if (!audioEl) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!audioCtx) {
    audioCtx = new AudioContext();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    dataArray = new Uint8Array(analyser.frequencyBinCount);
  }

  if (!hookedAudio.has(audioEl)) {
    const source = audioCtx.createMediaElementSource(audioEl);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
    hookedAudio.add(audioEl);
  }
}

function updateBeat() {
  const active = getActiveAudio();
  if (!analyser || !active || active.paused) {
    document.documentElement.style.setProperty('--beat', '0');
    return;
  }

  analyser.getByteFrequencyData(dataArray);

  let sum = 0;
  const bins = 12;
  for (let i = 0; i < bins; i++) {
    sum += dataArray[i];
  }
  const avg = sum / bins / 255;
  const beat = Math.min(1, Math.max(0, (avg - 0.15) * 1.4));
  document.documentElement.style.setProperty('--beat', beat.toFixed(3));

  rafId = requestAnimationFrame(updateBeat);
}

function playActiveSong(labelText = 'Now playing...') {
  const active = getActiveAudio();
  if (!active) return Promise.resolve();
  const inactive = active === nightMusic ? dayMusic : nightMusic;

  inactive?.pause();
  setupBeatVisualizer(active);

  if (audioCtx?.state === 'suspended') {
    audioCtx.resume();
  }

  return active.play().then(() => {
    playToggle?.classList.add('playing');
    if (trackLabel) trackLabel.textContent = labelText;
    cancelAnimationFrame(rafId);
    updateBeat();
  });
}

function startMusic() {
  playActiveSong('Now playing...').catch(() => {
    if (trackLabel) trackLabel.textContent = 'Tap anywhere to play';
    const unlock = () => {
      playActiveSong('Now playing...').catch(() => {});
      document.removeEventListener('click', unlock);
      document.removeEventListener('keydown', unlock);
    };
    document.addEventListener('click', unlock);
    document.addEventListener('keydown', unlock);
  });
}

startMusic();

playToggle?.addEventListener('click', (e) => {
  e.stopPropagation();
  const active = getActiveAudio();
  if (!active) return;

  if (active.paused) {
    playActiveSong('Now playing...').catch((err) =>
      console.warn('Could not play audio:', err.message)
    );
  } else {
    active.pause();
    playToggle.classList.remove('playing');
    if (trackLabel) trackLabel.textContent = 'Paused';
    cancelAnimationFrame(rafId);
    document.documentElement.style.setProperty('--beat', '0');
  }
});

// 5. Day / Night Theme Switch + Resume Night Song Position
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const themeLabel = document.getElementById('theme-label');

themeToggle?.addEventListener('click', (e) => {
  e.stopPropagation();
  const isDay = document.body.classList.toggle('day-mode');

  if (isDay) {
    if (themeIcon) themeIcon.textContent = '☀';
    if (themeLabel) themeLabel.textContent = 'Day';
    playActiveSong('Day song playing...').catch((err) =>
      console.warn('Add song2.mp3 to assets/audio/:', err.message)
    );
  } else {
    if (themeIcon) themeIcon.textContent = '☾';
    if (themeLabel) themeLabel.textContent = 'Night';
    playActiveSong('Night song playing...').catch((err) =>
      console.warn('Add song.mp3 to assets/audio/:', err.message)
    );
  }
});

// Ambient drifting bokeh (Night) / sunlit dust & petals (Day)
const particlesContainer = document.getElementById('ambient-particles');
if (particlesContainer) {
  const count = 24;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    // Roughly 1 in 3 becomes a tiny petal shape in Day mode
    const isPetal = i % 3 === 0;
    p.className = isPetal ? 'mote petal' : 'mote';

    const size = isPetal ? Math.random() * 8 + 7 : Math.random() * 14 + 5;
    p.style.setProperty('--size', `${size.toFixed(1)}px`);
    p.style.setProperty('--x', `${(Math.random() * 100).toFixed(2)}%`);
    p.style.setProperty('--drift', `${(Math.random() * 80 - 40).toFixed(1)}px`);
    p.style.setProperty('--dur', `${(Math.random() * 14 + 12).toFixed(1)}s`);
    p.style.setProperty('--delay', `${(-Math.random() * 24).toFixed(1)}s`);
    p.style.setProperty('--op', (Math.random() * 0.35 + 0.18).toFixed(2));
    particlesContainer.appendChild(p);
  }
}

// Opening curtain-lift stagger
(function runIntro() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const items = Array.from(document.querySelectorAll('.polaroid, .envelope'));
  // Start right as the title settles, spread across ~0.6s
  const startDelay = 0.22;
  const spread = 0.6;

  items.forEach((el, i) => {
    const step = items.length > 1 ? i / (items.length - 1) : 0;
    const delay = startDelay + step * spread;
    el.style.setProperty('--enter-delay', `${delay.toFixed(2)}s`);
  });

  document.body.classList.add('intro-active');

  // Remove the class once the last item settles so hover/cursor feel instant
  const totalMs = (startDelay + spread + 0.7) * 1000;
  setTimeout(() => {
    document.body.classList.remove('intro-active');
    items.forEach((el) => el.style.removeProperty('--enter-delay'));
  }, totalMs);
})();

