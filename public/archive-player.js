(function initArchivePlayer() {
  'use strict';

  const tracks = Array.isArray(window.ARCHIVE_POSTS) ? window.ARCHIVE_POSTS : [];
  const trackById = new Map(tracks.map(track => [track.id, track]));
  const audio = document.getElementById('archive-audio');
  const library = document.getElementById('archive-list');
  const storageKey = 'nesting-archive-state-v1';
  const waveformStorageKey = 'nesting-archive-waveforms-v1';
  const allowedVisualizers = ['spectrum', 'circle', 'scope', 'particles', 'pulse', 'ambient', 'off'];
  const allowedRepeats = ['off', 'all', 'one'];

  if (!audio || !library || tracks.length === 0) return;

  const el = {
    count: document.getElementById('archive-track-count'),
    player: document.getElementById('archive-player'),
    art: document.getElementById('archive-art'),
    artStage: document.getElementById('archive-art-stage'),
    artIndex: document.getElementById('archive-art-index'),
    kicker: document.getElementById('archive-player-kicker'),
    live: document.getElementById('archive-live-state'),
    title: document.getElementById('archive-current-title'),
    artist: document.getElementById('archive-current-artist'),
    meta: document.getElementById('archive-current-meta'),
    play: document.getElementById('archive-play'),
    previous: document.getElementById('archive-previous'),
    next: document.getElementById('archive-next'),
    shuffle: document.getElementById('archive-shuffle'),
    repeat: document.getElementById('archive-repeat'),
    repeatOne: document.getElementById('archive-repeat-one'),
    favorite: document.getElementById('archive-favorite'),
    mute: document.getElementById('archive-mute'),
    volume: document.getElementById('archive-volume'),
    speed: document.getElementById('archive-speed'),
    visualizerMode: document.getElementById('archive-visualizer-mode'),
    sleep: document.getElementById('archive-sleep-timer'),
    share: document.getElementById('archive-share'),
    expand: document.getElementById('archive-expand'),
    error: document.getElementById('archive-player-error'),
    waveform: document.getElementById('archive-waveform'),
    waveformCanvas: document.getElementById('archive-waveform-canvas'),
    waveformPlayhead: document.getElementById('archive-waveform-playhead'),
    waveformTooltip: document.getElementById('archive-waveform-tooltip'),
    waveformFallback: document.getElementById('archive-seek-fallback'),
    waveformMessage: document.getElementById('archive-waveform-message'),
    time: document.getElementById('archive-time-current'),
    duration: document.getElementById('archive-time-duration'),
    search: document.getElementById('archive-search'),
    filter: document.getElementById('archive-filter'),
    sort: document.getElementById('archive-sort'),
    year: document.getElementById('archive-year'),
    results: document.getElementById('archive-results'),
    empty: document.getElementById('archive-empty'),
    playAll: document.getElementById('archive-play-all'),
    shuffleAll: document.getElementById('archive-shuffle-all'),
    listView: document.getElementById('archive-list-view'),
    gridView: document.getElementById('archive-grid-view'),
    history: document.getElementById('archive-history-list'),
    historyClear: document.getElementById('archive-history-clear'),
    queueOpen: document.getElementById('archive-queue-open'),
    queueCount: document.getElementById('archive-queue-count'),
    queue: document.getElementById('archive-queue-panel'),
    queueClose: document.getElementById('archive-queue-close'),
    queueCurrent: document.getElementById('archive-queue-current'),
    queueList: document.getElementById('archive-queue-list'),
    queueEmpty: document.getElementById('archive-queue-empty'),
    queueDefault: document.getElementById('archive-queue-default'),
    queueClear: document.getElementById('archive-queue-clear'),
    mini: document.getElementById('archive-mini-player'),
    miniArt: document.getElementById('archive-mini-art'),
    miniTitle: document.getElementById('archive-mini-title'),
    miniArtist: document.getElementById('archive-mini-artist'),
    miniProgress: document.querySelector('#archive-mini-progress span'),
    miniPrevious: document.getElementById('archive-mini-previous'),
    miniPlay: document.getElementById('archive-mini-play'),
    miniNext: document.getElementById('archive-mini-next'),
    miniExpand: document.getElementById('archive-mini-expand'),
    miniClose: document.getElementById('archive-mini-close'),
    theater: document.getElementById('archive-theater'),
    theaterClose: document.getElementById('archive-theater-close'),
    theaterArt: document.getElementById('archive-theater-art'),
    theaterTitle: document.getElementById('archive-theater-title'),
    theaterMeta: document.getElementById('archive-theater-meta'),
    theaterPlay: document.getElementById('archive-theater-play'),
    theaterPrevious: document.getElementById('archive-theater-previous'),
    theaterNext: document.getElementById('archive-theater-next'),
    theaterFavorite: document.getElementById('archive-theater-favorite'),
    theaterVisualizerMode: document.getElementById('archive-theater-visualizer-mode'),
    theaterWaveform: document.getElementById('archive-theater-waveform'),
    theaterWaveformCanvas: document.getElementById('archive-theater-waveform-canvas'),
    theaterWaveformPlayhead: document.getElementById('archive-theater-waveform-playhead'),
    theaterTime: document.getElementById('archive-theater-time-current'),
    theaterDuration: document.getElementById('archive-theater-time-duration'),
    toast: document.getElementById('archive-toast'),
    visualizer: document.getElementById('archive-visualizer'),
    theaterVisualizer: document.getElementById('archive-theater-visualizer'),
  };

  function safeRead(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn(`Could not read ${key}:`, error);
      try { localStorage.removeItem(key); } catch (removeError) {
        console.warn(`Could not clear invalid ${key}:`, removeError);
      }
      return null;
    }
  }

  const saved = safeRead(storageKey);
  const savedState = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  const validIds = values => Array.isArray(values) ? values.filter(id => trackById.has(id)) : [];
  const initialId = trackById.has(savedState.currentId) ? savedState.currentId : null;
  const initialQueue = validIds(savedState.queue);
  const initialHistory = validIds(savedState.history);
  const initialStack = validIds(savedState.playbackStack);
  const initialVolume = Number(savedState.volume);
  const initialPosition = Number(savedState.position);
  const initialSpeed = Number(savedState.speed);

  const state = {
    currentId: initialId,
    queue: initialQueue,
    queueCustom: savedState.queueCustom === true,
    shuffle: savedState.shuffle === true,
    repeat: allowedRepeats.includes(savedState.repeat) ? savedState.repeat : 'off',
    favorites: new Set(validIds(savedState.favorites)),
    history: initialHistory.slice(0, 20),
    playbackStack: initialStack.slice(-40),
    volume: Number.isFinite(initialVolume) ? Math.max(0, Math.min(1, initialVolume)) : 0.8,
    muted: savedState.muted === true,
    speed: [0.75, 0.9, 1, 1.1, 1.25, 1.5].includes(initialSpeed) ? initialSpeed : 1,
    visualizer: allowedVisualizers.includes(savedState.visualizer) ? savedState.visualizer : 'spectrum',
    view: savedState.view === 'grid' ? 'grid' : 'list',
    sort: ['original', 'title', 'year', 'duration'].includes(savedState.sort) ? savedState.sort : 'original',
    filter: ['all', 'favorites', 'recent'].includes(savedState.filter) ? savedState.filter : 'all',
    year: typeof savedState.year === 'string' ? savedState.year : 'all',
  };

  let restorePosition = initialId && Number.isFinite(initialPosition) ? Math.max(0, initialPosition) : 0;
  let durationById = new Map();
  const savedDurations = savedState.durations && typeof savedState.durations === 'object' ? savedState.durations : {};
  Object.keys(savedDurations).forEach(id => {
    const duration = Number(savedDurations[id]);
    if (trackById.has(id) && Number.isFinite(duration) && duration > 0) durationById.set(id, duration);
  });

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[char]);
  }

  function trackFor(id) {
    return trackById.get(id) || null;
  }

  function trackIndex(id) {
    return tracks.findIndex(track => track.id === id);
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const value = Math.floor(seconds);
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
  }

  function artworkFor(track) {
    if (track.artwork) return track.artwork;
    let hash = 2166136261;
    for (const char of track.id) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    const seed = hash >>> 0;
    const hue = 270 + (seed % 90);
    const light = 12 + ((seed >>> 8) % 8);
    const artId = `grain-${track.id.replace(/[^a-z0-9-]/gi, '')}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
      <defs>
        <radialGradient id="${artId}" cx="${28 + (seed % 48)}%" cy="${25 + ((seed >>> 5) % 48)}%" r="80%">
          <stop stop-color="hsl(${hue} 12% ${light + 12}%)"/>
          <stop offset="1" stop-color="#050506"/>
        </radialGradient>
        <filter id="grain-${artId}"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .11 0"/></filter>
      </defs>
      <rect width="640" height="640" fill="url(#${artId})"/>
      <g fill="none" stroke="#ded4d9" stroke-opacity=".14">
        <circle cx="${180 + (seed % 270)}" cy="${170 + ((seed >>> 4) % 260)}" r="${100 + ((seed >>> 9) % 120)}"/>
        <circle cx="${180 + (seed % 270)}" cy="${170 + ((seed >>> 4) % 260)}" r="${145 + ((seed >>> 7) % 140)}"/>
        <path d="M0 ${300 + (seed % 160)} Q320 ${170 + ((seed >>> 3) % 280)} 640 ${230 + ((seed >>> 6) % 180)}"/>
        <path d="M${90 + (seed % 110)} 0 Q${300 + ((seed >>> 8) % 210)} 320 ${380 + ((seed >>> 11) % 160)} 640"/>
      </g>
      <rect width="640" height="640" filter="url(#grain-${artId})" opacity=".34"/>
      <path d="M32 32h576v576H32z" fill="none" stroke="#eee9e4" stroke-opacity=".12"/>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function updateArchiveAmbient(track) {
    const root = document.documentElement;
    if (!track) {
      root.style.removeProperty('--archive-ambient');
      return;
    }
    let hash = 2166136261;
    for (const char of track.id) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    const hue = 270 + ((hash >>> 0) % 90);
    root.style.setProperty('--archive-ambient', `hsla(${hue} 24% 38% / 0.13)`);
  }

  function writeState() {
    const durationState = {};
    durationById.forEach((duration, id) => { durationState[id] = duration; });
    const value = {
      currentId: state.currentId,
      queue: state.queue,
      queueCustom: state.queueCustom,
      shuffle: state.shuffle,
      repeat: state.repeat,
      favorites: Array.from(state.favorites),
      history: state.history.slice(0, 20),
      playbackStack: state.playbackStack.slice(-40),
      volume: audio.volume,
      muted: audio.muted,
      speed: audio.playbackRate,
      position: state.currentId ? (audio.currentTime || restorePosition || 0) : 0,
      durations: durationState,
      visualizer: state.visualizer,
      view: state.view,
      sort: state.sort,
      filter: state.filter,
      year: state.year,
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch (error) {
      console.warn('Archive listening preferences could not be saved:', error);
      showToast('preferences could not be saved on this device');
    }
  }

  const savedWaveforms = safeRead(waveformStorageKey);
  const waveformCache = new Map();
  if (savedWaveforms && typeof savedWaveforms === 'object' && !Array.isArray(savedWaveforms)) {
    Object.entries(savedWaveforms).forEach(([id, peaks]) => {
      if (trackById.has(id) && Array.isArray(peaks) && peaks.length >= 16 && peaks.length <= 512 &&
          peaks.every(value => Number.isInteger(value) && value >= 0 && value <= 255)) {
        waveformCache.set(id, peaks);
      }
    });
  }

  function writeWaveformCache() {
    const value = {};
    waveformCache.forEach((peaks, id) => { value[id] = peaks; });
    try {
      localStorage.setItem(waveformStorageKey, JSON.stringify(value));
    } catch (error) {
      console.warn('Generated waveform cache could not be saved:', error);
    }
  }

  let currentRequest = 0;
  let waveformRequest = 0;
  let waveformController = null;
  let audioContext = null;
  let analyser = null;
  let mediaSource = null;
  let frameId = 0;
  let sleepTimerId = 0;
  let toastTimerId = 0;
  let lastSavedPosition = 0;
  let suppressHistoryFor = '';
  let waveformDragging = false;
  let activePeaks = null;
  let toastMessage = '';
  let theaterReturnFocus = null;

  function showToast(message) {
    if (!el.toast || !message) return;
    toastMessage = message;
    el.toast.textContent = message;
    el.toast.classList.add('visible');
    if (toastTimerId) clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => {
      if (el.toast.textContent === toastMessage) el.toast.classList.remove('visible');
      toastTimerId = 0;
    }, 2300);
  }

  function getCurrentTrack() {
    return trackFor(state.currentId);
  }

  function currentDuration() {
    if (Number.isFinite(audio.duration) && audio.duration > 0) return audio.duration;
    return state.currentId ? (durationById.get(state.currentId) || 0) : 0;
  }

  function defaultQueueAfter(id) {
    const index = trackIndex(id);
    const order = state.shuffle
      ? shuffleIds(tracks.filter(track => track.id !== id).map(track => track.id))
      : tracks.slice(index + 1).map(track => track.id);
    return order;
  }

  function shuffleIds(ids) {
    const result = ids.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function syncPlayButton(button) {
    if (!button) return;
    const isPlaying = !!state.currentId && !audio.paused && !audio.ended;
    const glyph = button.querySelector('.archive-play-glyph');
    if (glyph) glyph.textContent = isPlaying ? 'Ⅱ' : '▶';
    else button.textContent = isPlaying ? 'Ⅱ' : '▶';
    button.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
    button.title = isPlaying ? 'Pause' : 'Play';
    button.setAttribute('aria-pressed', String(isPlaying));
  }

  function setFavoriteButton(button, track) {
    if (!button) return;
    const favorite = !!track && state.favorites.has(track.id);
    button.textContent = favorite ? '♥' : '♡';
    button.classList.toggle('is-favorite', favorite);
    button.setAttribute('aria-pressed', String(favorite));
    button.setAttribute('aria-label', favorite ? 'Remove from favorites' : 'Add to favorites');
  }

  function syncLibraryState() {
    library.querySelectorAll('.archive-entry').forEach(row => {
      const id = row.dataset.trackId;
      const playing = id === state.currentId && !audio.paused && !audio.ended;
      const selected = id === state.currentId;
      row.classList.toggle('is-playing', playing);
      row.classList.toggle('is-current', selected);
      const playButton = row.querySelector('[data-action="play"]');
      if (playButton) {
        playButton.setAttribute('aria-label', playing ? `Pause ${trackFor(id).title}` : `Play ${trackFor(id).title}`);
        playButton.setAttribute('aria-pressed', String(playing));
      }
      const number = row.querySelector('.archive-index-value');
      const equalizer = row.querySelector('.archive-equalizer');
      if (number) number.hidden = playing;
      if (equalizer) equalizer.hidden = !playing;
      const favoriteButton = row.querySelector('[data-action="favorite"]');
      if (favoriteButton) setFavoriteButton(favoriteButton, trackFor(id));
    });
  }

  function renderPlayer() {
    const track = getCurrentTrack();
    const selected = !!track;
    el.mini.hidden = !selected;
    document.body.classList.toggle('has-archive-mini', selected);
    el.player.classList.toggle('has-selection', selected);
    el.player.classList.toggle('is-playing', selected && !audio.paused && !audio.ended);
    if (selected) {
      const index = trackIndex(track.id);
      const art = artworkFor(track);
      const duration = durationById.get(track.id);
      updateArchiveAmbient(track);
      el.art.src = art;
      el.art.alt = `Abstract artwork for ${track.title}`;
      el.artIndex.textContent = `N / ${String(index + 1).padStart(2, '0')}`;
      el.kicker.textContent = !audio.paused && !audio.ended ? 'now playing' : 'selected recording';
      el.title.textContent = track.title;
      el.artist.textContent = 'nesting';
      el.meta.textContent = `${track.type} · ${track.year}${duration ? ` · ${formatTime(duration)}` : ''}`;
      el.miniArt.src = art;
      el.miniArt.alt = '';
      el.miniTitle.textContent = track.title;
      el.miniArtist.textContent = 'nesting';
      el.theaterArt.src = art;
      el.theaterArt.alt = `Abstract artwork for ${track.title}`;
      el.theaterTitle.textContent = track.title;
      el.theaterMeta.textContent = `${track.type} · ${track.year} · nesting`;
      setFavoriteButton(el.favorite, track);
      setFavoriteButton(el.theaterFavorite, track);
      el.live.querySelector('span').textContent = audio.error ? 'unavailable' : !audio.paused && !audio.ended ? 'playing' : 'ready';
      el.live.classList.toggle('is-active', !audio.paused && !audio.ended);
      syncPlayButton(el.play);
      syncPlayButton(el.miniPlay);
      syncPlayButton(el.theaterPlay);
      updateProgress();
    } else {
      updateArchiveAmbient(null);
      el.title.textContent = 'choose a track';
      el.artist.textContent = 'nesting';
      el.meta.textContent = 'the archive · 2026';
      el.kicker.textContent = 'select a recording';
      el.live.querySelector('span').textContent = 'ready';
      el.live.classList.remove('is-active');
      el.time.textContent = '0:00';
      el.duration.textContent = '0:00';
      el.miniProgress.style.width = '0%';
      el.art.removeAttribute('src');
      el.miniArt.removeAttribute('src');
      el.theaterArt.removeAttribute('src');
      syncPlayButton(el.play);
      syncPlayButton(el.miniPlay);
      syncPlayButton(el.theaterPlay);
      setFavoriteButton(el.favorite, null);
      setFavoriteButton(el.theaterFavorite, null);
    }
    el.shuffle.classList.toggle('is-active', state.shuffle);
    el.shuffle.setAttribute('aria-pressed', String(state.shuffle));
    el.shuffle.setAttribute('aria-label', `Shuffle ${state.shuffle ? 'on' : 'off'}`);
    el.repeat.classList.toggle('is-active', state.repeat !== 'off');
    el.repeat.setAttribute('aria-pressed', String(state.repeat !== 'off'));
    el.repeat.setAttribute('aria-label', `Repeat ${state.repeat}`);
    el.repeat.title = `Repeat ${state.repeat}`;
    el.repeatOne.hidden = state.repeat !== 'one';
    el.mute.classList.toggle('is-active', audio.muted);
    el.mute.setAttribute('aria-pressed', String(audio.muted));
    el.mute.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute');
    el.mute.textContent = audio.muted ? '◖×' : '◖';
    el.volume.value = String(Math.round(audio.volume * 100));
    el.volume.style.setProperty('--volume-level', `${Math.round(audio.volume * 100)}%`);
    el.speed.value = String(audio.playbackRate);
    el.visualizerMode.value = state.visualizer;
    el.theaterVisualizerMode.value = state.visualizer;
    el.listView.classList.toggle('active', state.view === 'list');
    el.gridView.classList.toggle('active', state.view === 'grid');
    el.listView.setAttribute('aria-pressed', String(state.view === 'list'));
    el.gridView.setAttribute('aria-pressed', String(state.view === 'grid'));
    library.classList.toggle('is-grid', state.view === 'grid');
    syncLibraryState();
    updateMediaSession();
  }

  function updateProgress() {
    const duration = currentDuration();
    const position = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    const progress = duration > 0 ? Math.max(0, Math.min(1, position / duration)) : 0;
    const elapsedText = formatTime(position);
    const durationText = formatTime(duration);
    el.time.textContent = elapsedText;
    el.duration.textContent = durationText;
    el.theaterTime.textContent = elapsedText;
    el.theaterDuration.textContent = durationText;
    el.miniProgress.style.width = `${progress * 100}%`;
    el.waveformPlayhead.style.left = `${progress * 100}%`;
    el.theaterWaveformPlayhead.style.left = `${progress * 100}%`;
    [el.waveform, el.theaterWaveform].forEach(waveform => {
      waveform.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
      waveform.setAttribute('aria-valuetext', `${elapsedText} of ${durationText}`);
      waveform.setAttribute('aria-disabled', String(!(duration > 0)));
    });
    if (duration > 0) {
      el.waveformFallback.value = String(Math.round(progress * 1000));
      el.waveformFallback.style.setProperty('--progress', `${progress * 100}%`);
    }
    drawWaveforms();
    if (state.currentId && Math.abs(position - lastSavedPosition) >= 5) {
      lastSavedPosition = position;
      writeState();
    }
  }

  function updateLiveStatus(label) {
    if (!el.live) return;
    const status = label || (audio.error ? 'unavailable' : !audio.paused && !audio.ended ? 'playing' : 'ready');
    el.live.querySelector('span').textContent = status;
    el.live.classList.toggle('is-active', status === 'playing');
  }

  function setError(message) {
    el.error.textContent = message;
    el.error.hidden = !message;
    if (message) updateLiveStatus('unavailable');
  }

  function renderLibrary() {
    if (el.count) {
      el.count.textContent = String(tracks.length).padStart(2, '0');
      el.count.parentElement.setAttribute('aria-label', `${tracks.length} tracks in the archive`);
    }
    const years = Array.from(new Set(tracks.map(track => String(track.year)))).sort((a, b) => b.localeCompare(a));
    if (el.year.options.length === 1) {
      years.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        el.year.appendChild(option);
      });
    }
    el.search.value = el.search.value || '';
    el.filter.value = state.filter;
    el.sort.value = state.sort;
    el.year.value = years.includes(state.year) ? state.year : 'all';
    state.year = el.year.value;

    const query = el.search.value.trim().toLowerCase();
    let visible = tracks.filter(track => {
      const matchesText = !query || `${track.title} ${track.type} ${track.year} nesting`.toLowerCase().includes(query);
      const matchesFilter = state.filter === 'all' ||
        (state.filter === 'favorites' && state.favorites.has(track.id)) ||
        (state.filter === 'recent' && state.history.includes(track.id));
      const matchesYear = state.year === 'all' || String(track.year) === state.year;
      return matchesText && matchesFilter && matchesYear;
    });
    if (state.sort === 'title') visible.sort((a, b) => a.title.localeCompare(b.title));
    else if (state.sort === 'year') visible.sort((a, b) => String(b.year).localeCompare(String(a.year)) || a.title.localeCompare(b.title));
    else if (state.sort === 'duration') visible.sort((a, b) => {
      const aDuration = durationById.get(a.id) || Infinity;
      const bDuration = durationById.get(b.id) || Infinity;
      return aDuration - bDuration;
    });
    else visible.sort((a, b) => trackIndex(a.id) - trackIndex(b.id));

    library.innerHTML = visible.map(track => {
      const index = trackIndex(track.id);
      const duration = durationById.get(track.id);
      const favorite = state.favorites.has(track.id);
      return `
        <article class="archive-entry" data-track-id="${escapeHTML(track.id)}">
          <span class="archive-index" aria-hidden="true">
            <span class="archive-index-value">${String(index + 1).padStart(2, '0')}</span>
            <span class="archive-equalizer" hidden><i></i><i></i><i></i></span>
          </span>
          <button class="archive-entry-art" type="button" data-action="play" aria-label="Play ${escapeHTML(track.title)}">
            <img src="${artworkFor(track)}" alt="" loading="lazy">
          </button>
          <div class="archive-copy">
            <div class="archive-meta"><span>${escapeHTML(track.type)}</span><span>${escapeHTML(track.year)}</span></div>
            <button class="archive-entry-title" type="button" data-action="play">${escapeHTML(track.title)}</button>
            <span class="archive-entry-artist">nesting</span>
          </div>
          <span class="archive-entry-duration" data-duration-for="${escapeHTML(track.id)}">${duration ? formatTime(duration) : '—:—'}</span>
          <div class="archive-entry-actions">
            <button class="archive-row-play" type="button" data-action="play" aria-label="Play ${escapeHTML(track.title)}" aria-pressed="false">▶</button>
            <button class="archive-row-favorite ${favorite ? 'is-favorite' : ''}" type="button" data-action="favorite" aria-label="${favorite ? 'Remove from' : 'Add to'} favorites" aria-pressed="${favorite}">${favorite ? '♥' : '♡'}</button>
            <details class="archive-more">
              <summary aria-label="More actions for ${escapeHTML(track.title)}">···</summary>
              <div class="archive-more-menu">
                <button type="button" data-action="play-next">play next</button>
                <button type="button" data-action="queue">add to queue</button>
                <button type="button" data-action="share">copy track link</button>
              </div>
            </details>
          </div>
        </article>`;
    }).join('');

    el.results.textContent = `${visible.length} ${visible.length === 1 ? 'recording' : 'recordings'}`;
    el.empty.hidden = visible.length > 0;
    syncLibraryState();
  }

  function renderQueue() {
    const current = getCurrentTrack();
    el.queueCount.textContent = String(state.queue.length);
    el.queueCurrent.innerHTML = current
      ? `<div class="archive-queue-now"><img src="${artworkFor(current)}" alt=""><div><span>now ${!audio.paused && !audio.ended ? 'playing' : 'selected'}</span><strong>${escapeHTML(current.title)}</strong></div></div>`
      : '<p class="archive-queue-current-empty">select a recording to begin</p>';
    el.queueList.innerHTML = state.queue.map((id, index) => {
      const track = trackFor(id);
      if (!track) return '';
      return `<li class="archive-queue-item" data-track-id="${escapeHTML(id)}">
        <span class="archive-queue-number">${String(index + 1).padStart(2, '0')}</span>
        <img src="${artworkFor(track)}" alt="" loading="lazy">
        <button class="archive-queue-track" type="button" data-action="play-queued"><strong>${escapeHTML(track.title)}</strong><small>${escapeHTML(track.type)} · ${escapeHTML(track.year)}</small></button>
        <div class="archive-queue-item-actions">
          <button type="button" data-action="move-up" aria-label="Move ${escapeHTML(track.title)} up" ${index === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" data-action="move-down" aria-label="Move ${escapeHTML(track.title)} down" ${index === state.queue.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" data-action="remove" aria-label="Remove ${escapeHTML(track.title)} from queue">×</button>
        </div>
      </li>`;
    }).join('');
    el.queueEmpty.hidden = state.queue.length > 0;
    el.queueList.hidden = state.queue.length === 0;
  }

  function renderHistory() {
    const recent = state.history.slice(0, 6);
    el.history.innerHTML = recent.map((id, index) => {
      const track = trackFor(id);
      if (!track) return '';
      return `<button class="archive-history-item" type="button" data-track-id="${escapeHTML(id)}" aria-label="Play ${escapeHTML(track.title)}">
        <span>${String(index + 1).padStart(2, '0')}</span>
        <img src="${artworkFor(track)}" alt="" loading="lazy">
        <span><strong>${escapeHTML(track.title)}</strong><small>${escapeHTML(track.type)} · ${escapeHTML(track.year)}</small></span>
        <i aria-hidden="true">▶</i>
      </button>`;
    }).join('');
    if (!recent.length) {
      el.history.innerHTML = '<p class="archive-history-empty">Your played tracks will gather here.</p>';
    }
    el.historyClear.disabled = recent.length === 0;
  }

  function openQueue() {
    el.queue.hidden = false;
    el.queueOpen.setAttribute('aria-expanded', 'true');
    el.queueClose.focus();
  }

  function closeQueue(restoreFocus) {
    if (el.queue.hidden) return;
    el.queue.hidden = true;
    el.queueOpen.setAttribute('aria-expanded', 'false');
    if (restoreFocus) el.queueOpen.focus();
  }

  function syncTrackViews() {
    renderPlayer();
    renderQueue();
    renderHistory();
  }

  function pushHistory(id) {
    if (!id) return;
    state.history = [id, ...state.history.filter(item => item !== id)].slice(0, 20);
    if (suppressHistoryFor === id) {
      suppressHistoryFor = '';
    } else if (state.playbackStack[state.playbackStack.length - 1] !== id) {
      state.playbackStack.push(id);
      state.playbackStack = state.playbackStack.slice(-40);
    }
    renderHistory();
    if (state.filter === 'recent') renderLibrary();
    writeState();
  }

  async function getAudioContext() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return null;
    if (!audioContext) {
      try {
        audioContext = new AudioContextConstructor();
      } catch (error) {
        console.warn('Web Audio is unavailable; using the standard media player:', error);
        return null;
      }
    }
    return audioContext;
  }

  async function prepareAudioGraph() {
    const context = await getAudioContext();
    if (!context) return null;
    if (!analyser) {
      analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.82;
    }
    if (!mediaSource) {
      try {
        mediaSource = context.createMediaElementSource(audio);
        mediaSource.connect(analyser);
        analyser.connect(context.destination);
      } catch (error) {
        console.warn('Audio analysis is unavailable; playback will continue without visualizers:', error);
        try {
          if (mediaSource) {
            mediaSource.disconnect();
            mediaSource.connect(context.destination);
          }
        } catch (fallbackError) {
          console.warn('Could not restore direct audio output:', fallbackError);
        }
        analyser = null;
        return null;
      }
    }
    if (context.state === 'suspended') {
      try { await context.resume(); } catch (error) {
        console.warn('Audio analysis context could not resume:', error);
        return null;
      }
    }
    return analyser;
  }

  async function generateWaveform(track, request) {
    if (waveformController) waveformController.abort();
    waveformController = new AbortController();
    const signal = waveformController.signal;
    try {
      const response = await fetch(new URL(track.audio, document.baseURI).href, { signal, cache: 'force-cache' });
      if (!response.ok) throw new Error(`Waveform audio request failed: HTTP ${response.status}`);
      const bytes = await response.arrayBuffer();
      if (request !== waveformRequest) return null;
      const context = await getAudioContext();
      if (!context) throw new Error('Web Audio is not available in this browser.');
      const decoded = await context.decodeAudioData(bytes);
      if (request !== waveformRequest) return null;
      const samples = decoded.getChannelData(0);
      const bars = Math.max(120, Math.min(220, Math.round(el.waveform.clientWidth / 4)));
      const stride = Math.max(1, Math.floor(samples.length / bars / 850));
      const bucketSize = Math.floor(samples.length / bars);
      let peak = 0;
      const rawPeaks = new Array(bars);
      for (let bar = 0; bar < bars; bar++) {
        let sum = 0;
        let count = 0;
        const start = bar * bucketSize;
        const end = bar === bars - 1 ? samples.length : (bar + 1) * bucketSize;
        for (let i = start; i < end; i += stride) {
          const sample = samples[i];
          sum += sample * sample;
          count++;
        }
        const value = count ? Math.sqrt(sum / count) : 0;
        rawPeaks[bar] = value;
        if (value > peak) peak = value;
      }
      const normalized = rawPeaks.map(value => Math.max(7, Math.min(255, Math.round((peak ? value / peak : 0) * 255))));
      durationById.set(track.id, decoded.duration);
      waveformCache.set(track.id, normalized);
      writeWaveformCache();
      return normalized;
    } catch (error) {
      if (error.name !== 'AbortError' && request === waveformRequest) {
        console.info(`Waveform fallback for "${track.title}":`, error.message);
      }
      return null;
    }
  }

  async function prepareWaveform(track) {
    const request = ++waveformRequest;
    activePeaks = waveformCache.get(track.id) || null;
    el.waveformMessage.textContent = activePeaks ? '' : 'reading the recording waveform…';
    el.waveform.hidden = false;
    el.waveformFallback.hidden = true;
    el.waveformFallback.disabled = true;
    if (activePeaks) {
      drawWaveforms();
      return;
    }
    const peaks = await generateWaveform(track, request);
    if (request !== waveformRequest || state.currentId !== track.id) return;
    if (peaks) {
      activePeaks = peaks;
      el.waveformMessage.textContent = '';
      el.waveform.hidden = false;
      el.waveformFallback.hidden = true;
      drawWaveforms();
    } else {
      activePeaks = null;
      el.waveform.hidden = true;
      el.waveformFallback.hidden = false;
      el.waveformFallback.disabled = !(currentDuration() > 0);
      el.waveformMessage.textContent = 'waveform unavailable · standard seeking active';
    }
  }

  function resizeCanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * ratio);
    const height = Math.round(rect.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { context, width: rect.width, height: rect.height };
  }

  function drawWaveform(canvas, playhead, progress) {
    const measured = resizeCanvas(canvas);
    if (!measured) return;
    const { context, width, height } = measured;
    context.clearRect(0, 0, width, height);
    if (!activePeaks || activePeaks.length === 0) return;
    const step = width / activePeaks.length;
    const playedIndex = progress * activePeaks.length;
    for (let i = 0; i < activePeaks.length; i++) {
      const amplitude = activePeaks[i] / 255;
      const barHeight = Math.max(2, amplitude * (height * 0.88));
      context.fillStyle = i <= playedIndex ? 'rgba(222, 201, 211, .94)' : 'rgba(206, 194, 201, .3)';
      context.fillRect(i * step + step * 0.22, (height - barHeight) / 2, Math.max(1, step * 0.56), barHeight);
    }
    if (playhead) playhead.style.left = `${Math.max(0, Math.min(1, progress)) * 100}%`;
  }

  function drawWaveforms() {
    const duration = currentDuration();
    const progress = duration > 0 ? Math.max(0, Math.min(1, audio.currentTime / duration)) : 0;
    drawWaveform(el.waveformCanvas, el.waveformPlayhead, progress);
    drawWaveform(el.theaterWaveformCanvas, el.theaterWaveformPlayhead, progress);
  }

  function seekTo(ratio) {
    const duration = currentDuration();
    if (!(duration > 0)) return;
    audio.currentTime = Math.max(0, Math.min(duration, duration * ratio));
    updateProgress();
  }

  function wireWaveform(waveform, canvas, playhead, tooltip) {
    const ratioFromEvent = event => {
      const rect = waveform.getBoundingClientRect();
      return Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    };
    waveform.addEventListener('pointerdown', event => {
      if (!(currentDuration() > 0)) return;
      waveformDragging = true;
      waveform.setPointerCapture(event.pointerId);
      seekTo(ratioFromEvent(event));
      event.preventDefault();
    });
    waveform.addEventListener('pointermove', event => {
      const ratio = ratioFromEvent(event);
      if (tooltip) {
        tooltip.textContent = formatTime(currentDuration() * ratio);
        tooltip.style.left = `${ratio * 100}%`;
        tooltip.classList.add('visible');
      }
      if (waveformDragging) seekTo(ratio);
    });
    waveform.addEventListener('pointerup', event => {
      if (waveformDragging) seekTo(ratioFromEvent(event));
      waveformDragging = false;
    });
    waveform.addEventListener('pointercancel', () => { waveformDragging = false; });
    waveform.addEventListener('pointerleave', () => {
      if (!waveformDragging && tooltip) tooltip.classList.remove('visible');
    });
    waveform.addEventListener('keydown', event => {
      if (!(currentDuration() > 0)) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        audio.currentTime = Math.max(0, Math.min(currentDuration(), audio.currentTime + (event.key === 'ArrowRight' ? 5 : -5)));
        updateProgress();
      } else if (event.key === 'Home') {
        event.preventDefault();
        seekTo(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        seekTo(1);
      }
    });
  }

  function syncMediaSessionPosition() {
    if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') return;
    const duration = currentDuration();
    if (!(duration > 0)) return;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: audio.playbackRate,
        position: Math.min(audio.currentTime || 0, duration),
      });
    } catch (error) {
      console.warn('Media Session position could not be updated:', error);
    }
  }

  function updateMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const track = getCurrentTrack();
    try {
      if (track && 'MediaMetadata' in window) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: 'nesting',
          album: 'nesting archive',
          artwork: [{ src: artworkFor(track), sizes: '640x640', type: 'image/svg+xml' }],
        });
      } else {
        navigator.mediaSession.metadata = null;
      }
      navigator.mediaSession.playbackState = !track ? 'none' : !audio.paused && !audio.ended ? 'playing' : 'paused';
    } catch (error) {
      console.warn('Media Session metadata could not be updated:', error);
    }

    const actions = [
      ['play', togglePlayback],
      ['pause', () => audio.pause()],
      ['previoustrack', previousTrack],
      ['nexttrack', nextTrack],
      ['seekbackward', details => {
        audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset || 10));
        updateProgress();
      }],
      ['seekforward', details => {
        audio.currentTime = Math.min(currentDuration(), audio.currentTime + (details.seekOffset || 10));
        updateProgress();
      }],
      ['seekto', details => {
        if (Number.isFinite(details.seekTime)) {
          audio.currentTime = Math.max(0, Math.min(currentDuration(), details.seekTime));
          updateProgress();
        }
      }],
    ];
    actions.forEach(([action, handler]) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch (error) {
        console.warn(`Media Session action "${action}" is unavailable:`, error);
      }
    });
    syncMediaSessionPosition();
  }

  function drawVisualizer(canvas) {
    const measured = resizeCanvas(canvas);
    if (!measured) return;
    const { context, width, height } = measured;
    context.clearRect(0, 0, width, height);
    if (!analyser || audio.paused || audio.ended || state.visualizer === 'off') return;
    const frequencies = new Uint8Array(analyser.frequencyBinCount);
    const waveform = new Uint8Array(analyser.fftSize);
    analyser.getByteFrequencyData(frequencies);
    analyser.getByteTimeDomainData(waveform);
    const bass = frequencies.slice(0, 12).reduce((sum, value) => sum + value, 0) / (12 * 255);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('user-reduced-motion');
    if (el.artStage) el.artStage.style.setProperty('--audio-pulse', reducedMotion ? '1' : String(1 + bass * 0.035));
    const backdrop = document.getElementById('ambient-backdrop');
    if (backdrop) {
      const reactive = !reducedMotion && document.body.dataset.audioAmbient !== 'off';
      backdrop.style.filter = state.visualizer === 'ambient' && reactive ? `brightness(${1 + bass * 0.16})` : '';
    }
    if (reducedMotion || state.visualizer === 'pulse' || state.visualizer === 'ambient' || state.visualizer === 'off') return;
    context.fillStyle = 'rgba(216, 199, 208, .78)';
    context.strokeStyle = 'rgba(216, 199, 208, .72)';
    context.lineWidth = 1.25;
    if (state.visualizer === 'scope') {
      context.beginPath();
      for (let i = 0; i < waveform.length; i++) {
        const x = (i / (waveform.length - 1)) * width;
        const y = (waveform[i] / 255) * height;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    } else if (state.visualizer === 'circle') {
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.2;
      const count = 72;
      for (let i = 0; i < count; i++) {
        const value = frequencies[Math.floor(i / count * 90)] / 255;
        const angle = (i / count) * Math.PI * 2;
        const inner = radius;
        const outer = radius + value * Math.min(width, height) * 0.28;
        context.beginPath();
        context.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
        context.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
        context.stroke();
      }
    } else if (state.visualizer === 'particles') {
      const count = 30;
      for (let i = 0; i < count; i++) {
        const value = frequencies[(i * 11) % 128] / 255;
        const x = ((i * 67) % 997) / 997 * width;
        const y = ((i * 139) % 991) / 991 * height;
        const radius = 0.8 + value * 2.8;
        context.globalAlpha = 0.2 + value * 0.75;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    } else {
      const count = Math.min(72, Math.floor(width / 4));
      const step = width / count;
      for (let i = 0; i < count; i++) {
        const value = frequencies[Math.floor(i / count * 110)] / 255;
        const barHeight = Math.max(1, value * height);
        context.globalAlpha = 0.25 + value * 0.7;
        context.fillRect(i * step + step * 0.22, height - barHeight, step * 0.56, barHeight);
      }
      context.globalAlpha = 1;
    }
  }

  function renderFrame() {
    frameId = 0;
    updateProgress();
    drawVisualizer(el.visualizer);
    if (!el.theater.hidden) drawVisualizer(el.theaterVisualizer);
    if (!audio.paused && !audio.ended && !document.hidden) frameId = requestAnimationFrame(renderFrame);
  }

  function startRenderLoop() {
    if (!frameId && !document.hidden) frameId = requestAnimationFrame(renderFrame);
  }

  function stopRenderLoop() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    if (el.artStage) el.artStage.style.setProperty('--audio-pulse', '1');
    const backdrop = document.getElementById('ambient-backdrop');
    if (backdrop) backdrop.style.filter = '';
    drawVisualizer(el.visualizer);
    drawVisualizer(el.theaterVisualizer);
  }

  async function playAudio() {
    if (!state.currentId) {
      if (!tracks.length) return;
      selectTrack(tracks[0].id, { autoplay: false });
    }
    setError('');
    try {
      await prepareAudioGraph();
      await audio.play();
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.warn('Archive playback could not start:', error);
        setError(error.name === 'NotAllowedError'
          ? 'Playback was blocked by the browser. Press play again to continue.'
          : 'This recording could not be played. Check that its audio file is available.');
        showToast('playback could not start');
      }
    }
  }

  function togglePlayback() {
    if (audio.paused || audio.ended) playAudio();
    else audio.pause();
  }

  function selectTrack(id, options) {
    const track = trackFor(id);
    if (!track) return;
    const opts = options || {};
    if (id === state.currentId && audio.src) {
      if (opts.autoplay) togglePlayback();
      return;
    }
    currentRequest++;
    const request = currentRequest;
    restorePosition = 0;
    activePeaks = null;
    setError('');
    if (waveformController) waveformController.abort();
    audio.pause();
    state.currentId = id;
    if (!opts.queueSelection) {
      state.queue = state.queueCustom
        ? state.queue.filter(queueId => queueId !== id)
        : defaultQueueAfter(id);
    }
    audio.src = new URL(track.audio, document.baseURI).href;
    audio.playbackRate = state.speed;
    audio.volume = state.volume;
    audio.muted = state.muted;
    audio.load();
    el.waveformMessage.textContent = 'reading the recording waveform…';
    el.waveform.hidden = false;
    el.waveformFallback.hidden = true;
    el.waveformFallback.disabled = true;
    syncTrackViews();
    renderLibrary();
    renderQueue();
    writeState();
    prepareWaveform(track);
    if (opts.autoplay) {
      playAudio().then(() => {
        if (request !== currentRequest) return;
        updateMediaSession();
      });
    }
  }

  function toggleFavorite(id) {
    const track = trackFor(id);
    if (!track) return;
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
      showToast('removed from favorites');
    } else {
      state.favorites.add(id);
      showToast('added to favorites');
    }
    renderLibrary();
    renderPlayer();
    writeState();
  }

  function addToQueue(id, playNext) {
    if (!trackById.has(id) || id === state.currentId) return;
    if (playNext) state.queue.unshift(id);
    else state.queue.push(id);
    state.queueCustom = true;
    renderQueue();
    renderPlayer();
    writeState();
    showToast(playNext ? 'added to play next' : 'added to queue');
  }

  function setDefaultQueue() {
    state.shuffle = false;
    state.queueCustom = false;
    state.queue = state.currentId ? tracks.slice(trackIndex(state.currentId) + 1).map(track => track.id) : tracks.map(track => track.id);
    renderQueue();
    renderPlayer();
    writeState();
    showToast('archive order restored');
  }

  function clearQueue() {
    state.queue = [];
    state.queueCustom = true;
    renderQueue();
    renderPlayer();
    writeState();
  }

  function stopAtEnd() {
    audio.pause();
    audio.currentTime = 0;
    updateProgress();
    updateLiveStatus('ready');
    syncTrackViews();
    writeState();
  }

  function nextTrack() {
    if (state.queue.length) {
      const id = state.queue.shift();
      state.queueCustom = true;
      renderQueue();
      selectTrack(id, { autoplay: true, queueSelection: true });
      writeState();
      return;
    }
    const index = trackIndex(state.currentId);
    if (state.shuffle) {
      const choices = tracks.filter(track => track.id !== state.currentId);
      if (!choices.length) {
        if (state.repeat === 'all') selectTrack(state.currentId, { autoplay: true, queueSelection: true });
        else stopAtEnd();
        return;
      }
      const chosen = choices[Math.floor(Math.random() * choices.length)];
      selectTrack(chosen.id, { autoplay: true, queueSelection: true });
      return;
    }
    const next = tracks[index + 1];
    if (next) selectTrack(next.id, { autoplay: true, queueSelection: true });
    else if (state.repeat === 'all') selectTrack(tracks[0].id, { autoplay: true, queueSelection: true });
    else stopAtEnd();
  }

  function previousTrack() {
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      updateProgress();
      return;
    }
    if (state.playbackStack.length > 1) {
      state.playbackStack.pop();
      const previous = state.playbackStack[state.playbackStack.length - 1];
      if (previous && previous !== state.currentId) {
        suppressHistoryFor = previous;
        selectTrack(previous, { autoplay: true, queueSelection: true });
        writeState();
        return;
      }
    }
    const index = trackIndex(state.currentId);
    const previous = tracks[Math.max(0, index - 1)];
    if (previous) selectTrack(previous.id, { autoplay: true, queueSelection: true });
  }

  function toggleShuffle() {
    state.shuffle = !state.shuffle;
    if (!state.queueCustom) state.queue = state.currentId ? defaultQueueAfter(state.currentId) : tracks.map(track => track.id);
    renderPlayer();
    renderQueue();
    writeState();
  }

  function cycleRepeat() {
    state.repeat = allowedRepeats[(allowedRepeats.indexOf(state.repeat) + 1) % allowedRepeats.length];
    renderPlayer();
    writeState();
  }

  function playAll(shuffle) {
    state.shuffle = shuffle;
    state.queueCustom = false;
    const ids = tracks.map(track => track.id);
    const order = shuffle ? shuffleIds(ids) : ids;
    const first = order.shift();
    state.queue = order;
    selectTrack(first, { autoplay: true, queueSelection: true });
    renderQueue();
    writeState();
  }

  function shareTrack(id) {
    const track = trackFor(id);
    if (!track) return;
    const url = new URL(window.location.href);
    url.hash = `/archive/${encodeURIComponent(id)}`;
    const text = url.toString();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('track link copied')).catch(error => {
        console.warn('Clipboard write failed:', error);
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    try {
      if (document.execCommand('copy')) showToast('track link copied');
      else showToast('copy this track link from your address bar');
    } catch (error) {
      console.warn('Clipboard fallback failed:', error);
      showToast('copy this track link from your address bar');
    } finally {
      input.remove();
    }
  }

  function toggleTheater(open) {
    const isOpen = typeof open === 'boolean' ? open : el.theater.hidden;
    if (isOpen === !el.theater.hidden) return;
    if (isOpen) {
      theaterReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : el.expand;
      closeQueue(false);
    }
    el.theater.hidden = !isOpen;
    document.body.classList.toggle('archive-theater-open', isOpen);
    if (isOpen) {
      el.theaterClose.focus();
      startRenderLoop();
    } else {
      const returnFocus = theaterReturnFocus && theaterReturnFocus.isConnected ? theaterReturnFocus : el.expand;
      theaterReturnFocus = null;
      returnFocus.focus();
    }
  }

  function startSleepTimer(minutes) {
    if (sleepTimerId) clearTimeout(sleepTimerId);
    sleepTimerId = 0;
    if (!minutes) return;
    sleepTimerId = setTimeout(() => {
      audio.pause();
      el.sleep.value = '0';
      sleepTimerId = 0;
      showToast('sleep timer paused playback');
    }, minutes * 60 * 1000);
    showToast(`sleep timer set for ${minutes} minutes`);
  }

  function handleLibraryAction(event) {
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;
    const row = actionButton.closest('.archive-entry');
    if (!row) return;
    const id = row.dataset.trackId;
    const action = actionButton.dataset.action;
    if (action === 'play') {
      if (id === state.currentId) togglePlayback();
      else selectTrack(id, { autoplay: true });
    } else if (action === 'favorite') toggleFavorite(id);
    else if (action === 'queue') addToQueue(id, false);
    else if (action === 'play-next') addToQueue(id, true);
    else if (action === 'share') shareTrack(id);
  }

  function handleQueueAction(event) {
    const button = event.target.closest('[data-action]');
    const item = button && button.closest('.archive-queue-item');
    if (!button || !item) return;
    const id = item.dataset.trackId;
    const index = state.queue.indexOf(id);
    if (button.dataset.action === 'play-queued') {
      state.queue.splice(index, 1);
      state.queueCustom = true;
      selectTrack(id, { autoplay: true, queueSelection: true });
      renderQueue();
    } else if (button.dataset.action === 'remove') {
      state.queue.splice(index, 1);
      state.queueCustom = true;
      renderQueue();
      renderPlayer();
      writeState();
    } else if (button.dataset.action === 'move-up' && index > 0) {
      [state.queue[index - 1], state.queue[index]] = [state.queue[index], state.queue[index - 1]];
      state.queueCustom = true;
      renderQueue();
      writeState();
    } else if (button.dataset.action === 'move-down' && index >= 0 && index < state.queue.length - 1) {
      [state.queue[index + 1], state.queue[index]] = [state.queue[index], state.queue[index + 1]];
      state.queueCustom = true;
      renderQueue();
      writeState();
    }
  }

  function onAudioPlay() {
    const youtubeClose = document.getElementById('youtube-player-close');
    const youtubePlayer = document.getElementById('youtube-player');
    if (youtubeClose && youtubePlayer && !youtubePlayer.hidden) youtubeClose.click();
    const releaseClose = document.getElementById('release-player-close');
    const releasePlayer = document.getElementById('release-player');
    if (releaseClose && releasePlayer && !releasePlayer.hidden) releaseClose.click();
    if (state.currentId) {
      pushHistory(state.currentId);
      writeState();
    }
    setError('');
    updateLiveStatus('playing');
    syncTrackViews();
    startRenderLoop();
    updateMediaSession();
  }

  function onAudioPause() {
    updateLiveStatus(audio.error ? 'unavailable' : 'ready');
    syncTrackViews();
    stopRenderLoop();
    writeState();
    if (audioContext && audioContext.state === 'running') {
      audioContext.suspend().catch(error => console.warn('Audio context could not suspend:', error));
    }
  }

  function toggleMute() {
    if (audio.muted || audio.volume === 0) {
      audio.muted = false;
      audio.volume = state.volume || 0.8;
    } else {
      state.volume = audio.volume;
      audio.muted = true;
    }
    renderPlayer();
    writeState();
  }

  function setVolume(value) {
    const volume = Math.max(0, Math.min(1, value));
    audio.volume = volume;
    audio.muted = volume === 0;
    if (volume > 0) state.volume = volume;
    el.volume.style.setProperty('--volume-level', `${Math.round(volume * 100)}%`);
    renderPlayer();
    writeState();
  }

  function updateVisualizerMode(mode) {
    if (!allowedVisualizers.includes(mode)) return;
    state.visualizer = mode;
    el.visualizerMode.value = mode;
    el.theaterVisualizerMode.value = mode;
    if (mode === 'off') {
      const backdrop = document.getElementById('ambient-backdrop');
      if (backdrop) backdrop.style.filter = '';
      if (el.artStage) el.artStage.style.setProperty('--audio-pulse', '1');
    }
    drawVisualizer(el.visualizer);
    drawVisualizer(el.theaterVisualizer);
    writeState();
  }

  function updateFilter(key, value) {
    state[key] = value;
    renderLibrary();
    writeState();
  }

  function handleKeyboard(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select, button, a, [role="button"], [role="slider"]'))) return;
    const key = event.key.toLowerCase();
    const duration = currentDuration();
    if (key === ' ' && state.currentId) {
      event.preventDefault();
      togglePlayback();
    } else if (key === 'arrowleft' && state.currentId && duration > 0) {
      event.preventDefault();
      audio.currentTime = Math.max(0, audio.currentTime - 5);
      updateProgress();
    } else if (key === 'arrowright' && state.currentId && duration > 0) {
      event.preventDefault();
      audio.currentTime = Math.min(duration, audio.currentTime + 5);
      updateProgress();
    } else if (key === 'arrowup') {
      event.preventDefault();
      setVolume(Math.min(1, audio.volume + 0.05));
    } else if (key === 'arrowdown') {
      event.preventDefault();
      setVolume(Math.max(0, audio.volume - 0.05));
    } else if (key === 'm') toggleMute();
    else if (key === 'n') nextTrack();
    else if (key === 'p') previousTrack();
    else if (key === 's') toggleShuffle();
    else if (key === 'r') cycleRepeat();
    else if (key === 'f') toggleTheater();
    else if (key === 'q') el.queue.hidden ? openQueue() : closeQueue(false);
  }

  function updateRouteTrack(event) {
    const id = typeof event.detail === 'string' ? event.detail : '';
    if (trackById.has(id)) selectTrack(id, { autoplay: false });
  }

  function setupInitialTrack() {
    audio.volume = state.volume;
    audio.muted = state.muted;
    audio.playbackRate = state.speed;
    renderLibrary();
    renderHistory();
    renderQueue();
    renderPlayer();
    if (state.currentId) {
      const track = getCurrentTrack();
      audio.src = new URL(track.audio, document.baseURI).href;
      audio.load();
      prepareWaveform(track);
    }
    writeState();
  }

  library.addEventListener('click', handleLibraryAction);
  library.addEventListener('click', event => {
    if (!event.target.closest('.archive-more')) {
      library.querySelectorAll('.archive-more[open]').forEach(menu => menu.removeAttribute('open'));
    }
  });
  el.queueList.addEventListener('click', handleQueueAction);
  el.history.addEventListener('click', event => {
    const button = event.target.closest('[data-track-id]');
    if (button) selectTrack(button.dataset.trackId, { autoplay: true });
  });

  el.search.addEventListener('input', () => renderLibrary());
  el.filter.addEventListener('change', () => updateFilter('filter', el.filter.value));
  el.sort.addEventListener('change', () => updateFilter('sort', el.sort.value));
  el.year.addEventListener('change', () => updateFilter('year', el.year.value));
  el.listView.addEventListener('click', () => { state.view = 'list'; renderPlayer(); writeState(); });
  el.gridView.addEventListener('click', () => { state.view = 'grid'; renderPlayer(); writeState(); });
  el.playAll.addEventListener('click', () => playAll(false));
  el.shuffleAll.addEventListener('click', () => playAll(true));
  el.play.addEventListener('click', togglePlayback);
  el.miniPlay.addEventListener('click', togglePlayback);
  el.theaterPlay.addEventListener('click', togglePlayback);
  el.previous.addEventListener('click', previousTrack);
  el.miniPrevious.addEventListener('click', previousTrack);
  el.theaterPrevious.addEventListener('click', previousTrack);
  el.next.addEventListener('click', nextTrack);
  el.miniNext.addEventListener('click', nextTrack);
  el.theaterNext.addEventListener('click', nextTrack);
  el.shuffle.addEventListener('click', toggleShuffle);
  el.repeat.addEventListener('click', cycleRepeat);
  el.favorite.addEventListener('click', () => { if (state.currentId) toggleFavorite(state.currentId); });
  el.theaterFavorite.addEventListener('click', () => { if (state.currentId) toggleFavorite(state.currentId); });
  el.mute.addEventListener('click', toggleMute);
  el.volume.addEventListener('input', () => setVolume(Number(el.volume.value) / 100));
  el.speed.addEventListener('change', () => {
    audio.playbackRate = Number(el.speed.value);
    state.speed = audio.playbackRate;
    writeState();
  });
  el.visualizerMode.addEventListener('change', () => updateVisualizerMode(el.visualizerMode.value));
  el.theaterVisualizerMode.addEventListener('change', () => updateVisualizerMode(el.theaterVisualizerMode.value));
  el.sleep.addEventListener('change', () => startSleepTimer(Number(el.sleep.value)));
  el.share.addEventListener('click', () => {
    if (state.currentId) shareTrack(state.currentId);
    else showToast('select a track to share');
  });
  el.expand.addEventListener('click', () => toggleTheater(true));
  el.miniExpand.addEventListener('click', () => toggleTheater(true));
  el.miniClose.addEventListener('click', () => {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    state.currentId = null;
    state.queue = [];
    state.queueCustom = false;
    restorePosition = 0;
    activePeaks = null;
    renderLibrary();
    syncTrackViews();
    writeState();
  });
  el.queueOpen.addEventListener('click', openQueue);
  el.queueClose.addEventListener('click', () => closeQueue(true));
  el.queueClear.addEventListener('click', clearQueue);
  el.queueDefault.addEventListener('click', setDefaultQueue);
  el.historyClear.addEventListener('click', () => {
    state.history = [];
    state.playbackStack = state.currentId ? [state.currentId] : [];
    renderHistory();
    if (state.filter === 'recent') renderLibrary();
    writeState();
    showToast('listening history cleared');
  });
  el.theaterClose.addEventListener('click', () => toggleTheater(false));
  el.queue.addEventListener('click', event => {
    if (event.target === el.queue) closeQueue(false);
  });
  el.theater.addEventListener('click', event => {
    if (event.target.classList.contains('archive-theater-backdrop')) toggleTheater(false);
  });
  el.waveformFallback.addEventListener('input', () => {
    if (currentDuration() > 0) seekTo(Number(el.waveformFallback.value) / 1000);
  });
  wireWaveform(el.waveform, el.waveformCanvas, el.waveformPlayhead, el.waveformTooltip);
  wireWaveform(el.theaterWaveform, el.theaterWaveformCanvas, el.theaterWaveformPlayhead, null);

  if (el.artStage && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const resetTilt = () => {
      el.artStage.style.setProperty('--art-tilt-x', '0deg');
      el.artStage.style.setProperty('--art-tilt-y', '0deg');
      el.artStage.style.setProperty('--art-light-x', '50%');
      el.artStage.style.setProperty('--art-light-y', '50%');
    };
    el.artStage.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || reducedMotion.matches ||
          document.documentElement.classList.contains('user-reduced-motion')) {
        resetTilt();
        return;
      }
      const rect = el.artStage.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      el.artStage.style.setProperty('--art-tilt-x', `${(0.5 - y) * 5}deg`);
      el.artStage.style.setProperty('--art-tilt-y', `${(x - 0.5) * 5}deg`);
      el.artStage.style.setProperty('--art-light-x', `${x * 100}%`);
      el.artStage.style.setProperty('--art-light-y', `${y * 100}%`);
    }, { passive: true });
    el.artStage.addEventListener('pointerleave', resetTilt, { passive: true });
  }

  audio.addEventListener('loadedmetadata', () => {
    if (!state.currentId) return;
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    if (duration > 0) {
      durationById.set(state.currentId, duration);
      el.waveformFallback.disabled = false;
      el.duration.textContent = formatTime(duration);
      el.theaterDuration.textContent = formatTime(duration);
      if (restorePosition > 0) {
        audio.currentTime = Math.min(restorePosition, Math.max(0, duration - 0.25));
        restorePosition = 0;
      }
      renderLibrary();
      renderPlayer();
      writeState();
    }
    if (!activePeaks && !el.waveform.hidden) {
      el.waveformFallback.hidden = false;
      el.waveformFallback.disabled = false;
    }
  });
  audio.addEventListener('durationchange', updateProgress);
  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('play', onAudioPlay);
  audio.addEventListener('pause', onAudioPause);
  audio.addEventListener('ended', () => {
    if (state.repeat === 'one') {
      audio.currentTime = 0;
      playAudio();
    } else {
      nextTrack();
    }
  });
  audio.addEventListener('waiting', () => updateLiveStatus('buffering'));
  audio.addEventListener('playing', () => updateLiveStatus('playing'));
  audio.addEventListener('error', () => {
    if (!state.currentId) return;
    const track = getCurrentTrack();
    setError(`“${track.title}” could not be loaded. Check that ${track.audio} exists in public/.`);
    showToast('recording unavailable');
    updateLiveStatus('unavailable');
  });
  audio.addEventListener('volumechange', () => {
    state.volume = audio.volume > 0 ? audio.volume : state.volume;
    state.muted = audio.muted;
    renderPlayer();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (!el.theater.hidden) {
        toggleTheater(false);
        return;
      }
      if (!el.queue.hidden) {
        closeQueue(true);
        return;
      }
    }
    if (event.key === 'Tab' && !el.theater.hidden) {
      const focusable = Array.from(el.theater.querySelectorAll('button:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'));
      if (focusable.length) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    handleKeyboard(event);
  });
  window.addEventListener('archive:track-route', updateRouteTrack);
  window.addEventListener('resize', () => {
    drawWaveforms();
    drawVisualizer(el.visualizer);
    if (!el.theater.hidden) drawVisualizer(el.theaterVisualizer);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopRenderLoop();
    else if (!audio.paused) startRenderLoop();
  });
  window.addEventListener('beforeunload', writeState);

  if ('mediaSession' in navigator) {
    updateMediaSession();
  }
  setupInitialTrack();
})();
