/* =========================================================
   The Calvin Collection — site logic
   Data comes from books.json. Listening progress is saved in
   this browser only (localStorage).
   ========================================================= */

const MOODS = [
  { name: 'Learn a new skill',        icon: '⟡', blurb: 'Practical know-how for the woods, the trail, and the backcountry.' },
  { name: 'Experience an adventure',  icon: '⛰', blurb: 'Real expeditions, shipwrecks, and survival against the odds.' },
  { name: 'Expand my knowledge',      icon: '✦', blurb: 'Deep dives into how people, nature, and decisions really work.' },
  { name: 'Inside the world of cults', icon: '◉', blurb: 'Leaders, followers, escapes, and the psychology that holds it together.' },
  { name: 'Understand the markets',   icon: '↗', blurb: 'Legendary traders, market history, and how money minds think.' },
  { name: 'Learn from the past',      icon: '⌛', blurb: 'History told well: what happened, why, and what it means now.' }
];

const STORAGE_KEY = 'calvin-collection-v2';
const CAUTION_TAGS = ['foraging', 'edible plants'];

const $ = id => document.getElementById(id);
let books = [];
let state = { q: '', genre: '', type: '', mood: '', length: '', sort: 'curated', view: 'all', tag: '' };
let progress = loadProgress();

/* ---------- Storage ---------- */
function loadProgress() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; }
  catch { return {}; }
}
function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); }
  catch { $('status').textContent = 'Your browser is blocking storage, so your list won\'t be remembered.'; }
}
const entry = id => progress[id] || null;
const isSaved = id => !!progress[id];
const isFinished = id => progress[id]?.status === 'finished';
const today = () => new Date().toISOString().slice(0, 10);

/* ---------- Small helpers ---------- */
function el(tag, opts = {}, children = []) {
  const e = document.createElement(tag);
  if (opts.cls) e.className = opts.cls;
  if (opts.text != null) e.textContent = opts.text;
  if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) e.setAttribute(k, v);
  if (opts.on) for (const [k, v] of Object.entries(opts.on)) e.addEventListener(k, v);
  for (const c of [].concat(children)) if (c) e.append(c);
  return e;
}
const list = v => Array.isArray(v) ? v : (v ? [v] : []);
const audibleUrl = b => b.audibleUrl ||
  'https://www.audible.com/search?keywords=' + encodeURIComponent(`${b.title} ${b.author}`);
const allGenres = b => [b.genre, ...list(b.secondaryGenres)];
const allTypes = b => [b.type, ...list(b.secondaryTypes)];
const formatDate = iso => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};
function coverClass(b) {
  const g = b.genre || '';
  if (g.includes('Cult')) return 'cover walnut';
  if (g.includes('Invest') || g.includes('Business')) return 'cover';
  return 'cover alt';
}
function buildCover(b) {
  const c = el('div', { cls: coverClass(b) });
  if (b.cover) {
    c.classList.add('has-img');
    c.append(el('img', { attrs: { src: b.cover, alt: `${b.title} cover`, loading: 'lazy' } }));
  } else {
    c.textContent = b.title;
  }
  return c;
}

/* ---------- Filtering ---------- */
function matches(b) {
  if (state.view === 'saved' && !isSaved(b.id)) return false;
  if (state.view === 'finished' && !isFinished(b.id)) return false;
  if (state.genre && !allGenres(b).includes(state.genre)) return false;
  if (state.type && !allTypes(b).includes(state.type)) return false;
  if (state.mood && !list(b.moods).includes(state.mood)) return false;
  if (state.tag && !list(b.tags).some(t => t.toLowerCase() === state.tag.toLowerCase())) return false;
  if (state.length) {
    const [min, max] = state.length.split('-').map(Number);
    const m = Number(b.durationMinutes) || 0;
    if (m < min || m >= max) return false;
  }
  if (state.q) {
    const hay = [b.title, b.subtitle, b.author, b.narrator, ...allGenres(b), ...allTypes(b),
      ...list(b.tags), ...list(b.moods), b.description, b.listenWhen].join(' ').toLowerCase();
    if (!state.q.split(/\s+/).every(word => hay.includes(word))) return false;
  }
  return true;
}
function sorted(arr) {
  const a = [...arr];
  switch (state.sort) {
    case 'title': return a.sort((x, y) => x.title.replace(/^(The|A) /, '').localeCompare(y.title.replace(/^(The|A) /, '')));
    case 'short': return a.sort((x, y) => (x.durationMinutes || 0) - (y.durationMinutes || 0));
    case 'long': return a.sort((x, y) => (y.durationMinutes || 0) - (x.durationMinutes || 0));
    case 'recent': return a.sort((x, y) => (y.dateAdded || '').localeCompare(x.dateAdded || '') || y.id - x.id);
    default: return a;
  }
}
const filtersActive = () => !!(state.q || state.genre || state.type || state.mood || state.length || state.tag);

/* ---------- Book card ---------- */
function bookCard(b) {
  const card = el('article', { cls: 'book', attrs: { id: `book-${b.id}` } });

  // Top: cover + title block
  const head = el('div', {}, [
    el('div', { cls: 'meta', text: [b.genre, b.type].filter(Boolean).join(' · ') }),
    el('h3', { text: b.title }),
    b.subtitle ? el('p', { cls: 'subtitle', text: b.subtitle }) : null,
    el('p', { cls: 'byline' }, [document.createTextNode(b.author)]),
    b.narrator ? el('p', { cls: 'byline' }, [el('span', { text: 'Narrated by ' }), document.createTextNode(b.narrator)]) : null,
    el('div', { cls: 'facts' }, [
      b.duration ? el('span', { text: `◷ ${b.duration}` }) : null,
      b.format ? el('span', { text: b.format }) : null,
      isFinished(b.id) ? el('span', { cls: 'status-flag', text: '✓ Finished' })
        : isSaved(b.id) ? el('span', { cls: 'status-flag', text: '★ On my list' }) : null
    ])
  ]);
  card.append(el('div', { cls: 'book-top' }, [buildCover(b), head]));

  // Listen to this when…
  if (b.listenWhen) {
    card.append(el('p', { cls: 'listen-when' }, [el('strong', { text: 'Listen to this when…' }), document.createTextNode(b.listenWhen)]));
  }
  if (b.description) card.append(el('p', { cls: 'description', text: b.description }));
  if (b.note) card.append(el('p', { cls: 'personal', text: b.note }));

  // Suitability badges
  const suit = list(b.listeningSuitability);
  if (suit.length) {
    card.append(el('div', { cls: 'suitability' }, suit.map(s => el('span', {
      cls: 'suit' + (s.startsWith('Visual') ? ' visual' : s.startsWith('Focused') ? ' focused' : ''),
      text: s === 'Audio Friendly' ? '🎧 Audio friendly' : s === 'Focused Listening' ? '◎ Focused listening'
        : s.startsWith('Visual') ? '◫ Visual reference helpful' : s
    }))));
  }
  if (list(b.tags).some(t => CAUTION_TAGS.includes(t.toLowerCase()))) {
    card.append(el('p', { cls: 'caution', text: 'Heads up: listening alone isn\'t enough to safely identify wild plants. Pair it with a regional field guide and hands-on instruction before eating anything you forage.' }));
  }

  // Tags (click to filter)
  if (list(b.tags).length) {
    card.append(el('div', { cls: 'tags' }, list(b.tags).map(t => el('button', {
      cls: 'tag', text: t,
      attrs: { type: 'button', 'aria-pressed': String(state.tag.toLowerCase() === t.toLowerCase()), title: `Show books tagged "${t}"` },
      on: { click: () => setTag(t) }
    }))));
  }

  // Expandable details
  const rows = [
    ['Genres', allGenres(b).join(', ')],
    ['Listening types', allTypes(b).join(', ')],
    ['Moods', list(b.moods).join(', ')],
    ['Companion material', b.companionMaterials],
    ['Edition', b.editionNote],
    ['Added', formatDate(b.dateAdded)]
  ].filter(([, v]) => v);
  card.append(el('details', { cls: 'more' }, [
    el('summary', { text: 'More details' }),
    el('dl', {}, rows.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })]))
  ]));

  // Rating (only once finished)
  if (isFinished(b.id)) {
    const r = entry(b.id).rating || 0;
    const stars = [1, 2, 3, 4, 5].map(n => el('button', {
      cls: n <= r ? 'on' : '', text: '★',
      attrs: { type: 'button', 'aria-label': `Rate ${n} out of 5` },
      on: { click: () => { progress[b.id].rating = (r === n ? 0 : n); saveProgress(); renderAll(b.id); } }
    }));
    card.append(el('div', { cls: 'rating' }, [
      el('span', { text: 'Your rating:' }), ...stars,
      entry(b.id).finishedOn ? el('span', { cls: 'finished-on', text: `Finished ${formatDate(entry(b.id).finishedOn)}` }) : null
    ]));
  }

  // Actions
  const saved = isSaved(b.id), finished = isFinished(b.id);
  card.append(el('div', { cls: 'book-actions' }, [
    el('a', { text: 'Listen on Audible ↗', attrs: { href: audibleUrl(b), target: '_blank', rel: 'noopener noreferrer' } }),
    el('button', {
      text: saved ? (finished ? 'Remove from list' : '★ Saved') : 'Save to list',
      attrs: { type: 'button', 'aria-pressed': String(saved && !finished) },
      on: { click: () => { if (saved) delete progress[b.id]; else progress[b.id] = { status: 'saved' }; saveProgress(); renderAll(b.id); } }
    }),
    el('button', {
      text: finished ? '✓ Finished' : 'Mark finished',
      attrs: { type: 'button', 'aria-pressed': String(finished) },
      on: { click: () => {
        if (finished) progress[b.id] = { status: 'saved' };
        else progress[b.id] = { ...(progress[b.id] || {}), status: 'finished', finishedOn: today() };
        saveProgress(); renderAll(b.id);
      } }
    })
  ]));
  return card;
}

/* ---------- Page detection ---------- */
// index.html has the library; picks.html has the shelves.
const onLibraryPage = () => !!$('books');
const onPicksPage = () => !!$('featuredRow');

/* ---------- Rendering ---------- */
function renderLibrary() {
  if (!onLibraryPage()) return;
  const shown = sorted(books.filter(matches));
  const box = $('books');
  box.replaceChildren(...shown.map(bookCard));
  if (!shown.length) {
    box.append(el('p', { cls: 'empty', text:
      state.view === 'saved' ? 'Your list is empty. Tap "Save to list" on any book to keep it here.'
      : state.view === 'finished' ? 'Nothing finished yet. Mark a book finished to rate it and keep a record.'
      : 'No audiobooks match those filters. Try clearing one.' }));
  }
  const plural = n => `${n} audiobook${n === 1 ? '' : 's'}`;
  $('status').textContent = !shown.length ? ''
    : (filtersActive() || state.view !== 'all') ? `Showing ${shown.length} of ${books.length} audiobooks` : `All ${plural(shown.length)}`;

  // Title + mood banner make it obvious which list is showing
  const mood = MOODS.find(m => m.name === state.mood);
  $('libraryTitle').textContent = mood && state.view === 'all' ? mood.name
    : { all: 'Find your next great listen.', saved: 'Your listening list.', finished: 'Finished listens.' }[state.view];
  $('moodBanner').hidden = !mood;
  if (mood) {
    $('moodBanner').replaceChildren(
      el('p', { text: `${mood.blurb} ${plural(shown.length)} picked for this mood.` }),
      el('button', { cls: 'link-button', text: '← Back to all moods', attrs: { type: 'button' }, on: { click: () => { state.mood = ''; syncControls(); renderLibrary(); $('moods').scrollIntoView({ behavior: 'smooth' }); } } }),
      el('button', { cls: 'link-button', text: 'Show the whole collection', attrs: { type: 'button' }, on: { click: () => { resetFilters(); renderLibrary(); } } })
    );
  }
  $('clearFilters').hidden = !filtersActive();
  $('activeTag').replaceChildren(state.tag ? el('button', {
    cls: 'chip-active', text: `Tag: ${state.tag}  ✕`, attrs: { type: 'button', 'aria-label': `Remove tag filter ${state.tag}` },
    on: { click: () => setTag('') }
  }) : '');

  // Tab counts
  const counts = { all: books.length, saved: books.filter(b => isSaved(b.id)).length, finished: books.filter(b => isFinished(b.id)).length };
  document.querySelectorAll('.tab').forEach(t => {
    const v = t.dataset.view;
    t.setAttribute('aria-pressed', String(state.view === v));
    t.replaceChildren(document.createTextNode(t.dataset.label), el('span', { cls: 'count', text: `(${counts[v]})` }));
  });

  // Mood tile highlight
  document.querySelectorAll('.mood-card').forEach(m => m.setAttribute('aria-pressed', String(state.mood === m.dataset.mood)));
}

const RECENT_COUNT = 6;
function renderShelves() {
  if (!onPicksPage()) return;
  const featured = books.filter(b => b.featured);
  $('featuredRow').replaceChildren(...featured.map(bookCard));
  $('featured').hidden = !featured.length;

  const recent = [...books]
    .sort((x, y) => (y.dateAdded || '').localeCompare(x.dateAdded || '') || y.id - x.id)
    .slice(0, RECENT_COUNT);
  $('recentRow').replaceChildren(...recent.map(bookCard));
}

function renderMoods() {
  if (!$('moodGrid')) return;
  $('moodGrid').replaceChildren(...MOODS.map(m => {
    const n = books.filter(b => list(b.moods).includes(m.name)).length;
    return el('button', {
      cls: 'mood-card', attrs: { type: 'button', 'data-mood': m.name, 'aria-pressed': 'false' },
      on: { click: () => chooseMood(m.name) }
    }, [
      el('span', { cls: 'mood-icon', text: m.icon, attrs: { 'aria-hidden': 'true' } }),
      el('h3', { text: m.name }),
      el('p', { text: m.blurb }),
      el('span', { cls: 'mood-count', text: `${n} listen${n === 1 ? '' : 's'} →` })
    ]);
  }));
}

// Re-render after saving/finishing/rating, keeping the scroll position
function renderAll(focusId) {
  const y = window.scrollY;
  renderLibrary();
  renderShelves();
  if (focusId != null) window.scrollTo({ top: y });
}

/* ---------- Actions ---------- */
function syncControls() {
  if (!onLibraryPage()) return;
  $('search').value = state.q; $('genre').value = state.genre; $('type').value = state.type;
  $('mood').value = state.mood; $('length').value = state.length; $('sort').value = state.sort;
}
function resetFilters() {
  Object.assign(state, { q: '', genre: '', type: '', mood: '', length: '', tag: '' });
  syncControls();
}
function chooseMood(name) {
  const same = state.mood === name;
  resetFilters();
  state.view = 'all';
  state.mood = same ? '' : name;
  syncControls(); renderLibrary();
  $('libraryTitle').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function setTag(t) {
  // On the picks page, tags open the library filtered by that tag
  if (!onLibraryPage()) { location.href = 'index.html?tag=' + encodeURIComponent(t) + '#library'; return; }
  state.tag = state.tag.toLowerCase() === t.toLowerCase() ? '' : t;
  renderLibrary();
  if (state.tag) $('library').scrollIntoView({ behavior: 'smooth' });
}
function showBook(id) {
  resetFilters(); state.view = 'all'; syncControls(); renderLibrary();
  const card = $(`book-${id}`);
  if (!card) return;
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  card.classList.remove('highlight'); void card.offsetWidth; card.classList.add('highlight');
}
function pickForMe() {
  let pool = filtersActive() ? books.filter(matches) : books;
  const unfinished = pool.filter(b => !isFinished(b.id));
  if (unfinished.length) pool = unfinished;
  if (!pool.length) pool = books;
  if (!pool.length) return;
  const b = pool[Math.floor(Math.random() * pool.length)];
  $('pick').replaceChildren(
    el('div', { cls: 'pick-label', text: 'YOUR NEXT LISTEN' }),
    el('h3', { text: b.title }),
    el('p', { text: `${b.author} · ${b.duration}` }),
    b.listenWhen ? el('p', { text: `Listen when ${b.listenWhen.charAt(0).toLowerCase()}${b.listenWhen.slice(1)}` }) : null,
    el('div', { cls: 'pick-links' }, [
      el('a', { text: 'Listen on Audible ↗', attrs: { href: audibleUrl(b), target: '_blank', rel: 'noopener noreferrer' } }),
      el('button', { text: 'See details', attrs: { type: 'button' }, on: { click: () => showBook(b.id) } }),
      el('button', { text: 'Pick again', attrs: { type: 'button' }, on: { click: pickForMe } })
    ])
  );
}

/* ---------- Setup ---------- */
function fillSelect(id, values) {
  for (const v of values) $(id).append(el('option', { text: v, attrs: { value: v } }));
}
function wireLibraryControls() {
  $('search').addEventListener('input', e => { state.q = e.target.value.toLowerCase().trim(); renderLibrary(); });
  for (const key of ['genre', 'type', 'mood', 'length', 'sort']) {
    $(key).addEventListener('change', e => { state[key] = e.target.value; renderLibrary(); });
  }
  $('clearFilters').addEventListener('click', () => { resetFilters(); renderLibrary(); });
  document.querySelectorAll('.tab').forEach(t => {
    t.dataset.label = t.textContent.trim();
    t.addEventListener('click', () => { state.view = t.dataset.view; renderLibrary(); });
  });
  $('navList')?.addEventListener('click', () => { state.view = 'saved'; renderLibrary(); });
  $('random')?.addEventListener('click', pickForMe);
}

// Lets other pages link in: index.html?view=saved, ?tag=Bushcraft, ?book=7
function applyUrlParams() {
  const params = new URLSearchParams(location.search);
  if (params.get('view')) state.view = params.get('view');
  if (params.get('tag')) state.tag = params.get('tag');
  if (params.get('book')) { setTimeout(() => showBook(Number(params.get('book'))), 50); }
}

fetch('books.json')
  .then(r => { if (!r.ok) throw new Error('Could not load books'); return r.json(); })
  .then(data => {
    books = data;
    if (onLibraryPage()) {
      const uniq = arr => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b));
      fillSelect('genre', uniq(books.flatMap(allGenres)));
      fillSelect('type', uniq(books.flatMap(allTypes)));
      fillSelect('mood', MOODS.map(m => m.name));
      wireLibraryControls();
      // On phones, tuck the filter controls away so results show first
      if (window.matchMedia('(max-width: 650px)').matches) $('filterPanel').open = false;
      applyUrlParams();
    }
    renderMoods();
    renderShelves();
    renderLibrary();
    if (onLibraryPage() && (state.tag || state.view !== 'all')) $('library').scrollIntoView();
  })
  .catch(() => {
    const target = $('status') || $('picksStatus');
    if (target) target.textContent = 'Unable to load the collection. Open this site through a local web server (see README).';
  });

/* ---------- Share button ---------- */
// Uses the phone's own share sheet (Messages, etc.); falls back to copying the link.
const SITE_URL = 'https://kayleethornhill.github.io/the-calvin-collection/';
document.querySelectorAll('[data-share]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const data = { title: 'The Calvin Collection', text: 'For the road, the woods, work, and everything in between.', url: SITE_URL };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(SITE_URL);
      btn.textContent = 'Link copied ✓';
      setTimeout(() => { btn.textContent = 'Share this site ↗'; }, 2500);
    } catch { /* share sheet closed */ }
  });
});
