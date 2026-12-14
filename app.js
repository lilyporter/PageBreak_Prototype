const main = document.querySelector('#main');
const storageKey = 'pagebreak-reading-journal-v1';
const books = Object.fromEntries(catalog.map(book => [book.id, book]));
const lightTextBelow = { terracotta: 48.9, green: 40.9, gold: 40.4, wine: 52.1, blue: 41.5 };
const filters = { all: 'All books', reading: 'Currently reading', unread: 'To-read', finished: 'Finished' };
const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long' });
const shortMonth = new Intl.DateTimeFormat(undefined, { month: 'short' });
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
let filter = 'all';
let lastRoute = '';
let statusTimer;

function sampleData() {
  const now = new Date();
  const earlierMonth = (offset) => new Date(now.getFullYear(), now.getMonth() - offset, 12, 12).getTime();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12).getTime();
  return {
    shelf: Object.fromEntries(catalog.filter(book => book.startingPage !== undefined)
      .map(book => [book.id, book.startingPage])),
    selected: 'jane',
    sessions: [
      { id: 'sample-1', book: 'jane', date: yesterday, seconds: 1500, before: 42, after: 64 },
      { id: 'sample-2', book: 'wuthering', date: earlierMonth(1), seconds: 2160, before: 170, after: 212 },
      { id: 'sample-3', book: 'crime', date: earlierMonth(2), seconds: 2520, before: 619, after: 671 },
      { id: 'sample-4', book: 'dorian', date: earlierMonth(3), seconds: 1860, before: 224, after: 254 }
    ],
    active: null
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return sampleData();
    const parsed = JSON.parse(saved);
    return parsed && parsed.shelf && Array.isArray(parsed.sessions) ? parsed : sampleData();
  } catch {
    return sampleData();
  }
}

let state = loadState();

function save(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    state = next;
    return true;
  } catch {
    announce('PageBreak couldn’t save to this browser. Check that browser storage is available.');
    return false;
  }
}

function announce(message) {
  const status = document.querySelector('#status');
  clearTimeout(statusTimer);
  status.hidden = false;
  status.textContent = message;
  statusTimer = setTimeout(() => { status.hidden = true; }, 4600);
}

function percent(book, page) {
  if (page === book.total) return 100;
  return page === 0 ? 0 : Math.max(1, Math.min(99, Math.round(page / book.total * 100)));
}

function category(book) {
  const page = state.shelf[book.id];
  if (page === book.total) return 'finished';
  return page > 0 ? 'reading' : 'unread';
}

const pagesRead = session => (session.after ?? session.before) - session.before;
const dayKey = stamp => new Date(stamp).toDateString();

function streak() {
  const days = new Set(state.sessions.map(session => dayKey(session.date)));
  const day = new Date();
  if (!days.has(dayKey(day))) day.setDate(day.getDate() - 1);
  let count = 0;
  while (days.has(dayKey(day))) {
    count++;
    day.setDate(day.getDate() - 1);
  }
  return count;
}

function formatTime(seconds) {
  if (seconds < 60) return `${seconds}s`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function monthlyStats(date) {
  const sessions = state.sessions.filter(session => {
    const when = new Date(session.date);
    return when.getMonth() === date.getMonth() && when.getFullYear() === date.getFullYear();
  });
  return {
    count: sessions.length,
    pages: sessions.reduce((sum, item) => sum + pagesRead(item), 0),
    seconds: sessions.reduce((sum, item) => sum + item.seconds, 0)
  };
}

function header(title, description = '', back = '') {
  return `<div class="page-head">${back}
    <h1>${title}</h1>${description ? `<p>${description}</p>` : ''}
  </div>`;
}
const chevron = direction => `<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${direction === 'back' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const backLink = (target, label) => `<a class="btn btn-light back" href="#${target}">${chevron('back')}${label}</a>`;
const detailLink = (target, label) => `<a class="btn btn-outline-primary detail-link" href="#${target}">${label}${chevron('forward')}</a>`;
const button = (label, action, variant = 'primary') =>
  `<button class="btn btn-${variant}" type="button" data-action="${action}">${label}</button>`;
const cover = book => `<span class="mini-cover ${book.palette}" aria-hidden="true">${book.title.split(' ').slice(0, 2).map(word => word[0]).join('')}</span>`;

function spine(book, index) {
  const done = percent(book, state.shelf[book.id]);
  const light = 87 - done * .53;
  const status = done === 100 ? 'Finished' : done === 0 ? 'To-read' : `${done}%`;
  return `<button class="spine ${book.palette} ${light < lightTextBelow[book.palette] ? 'dark' : ''}" type="button" data-go="book/${book.id}"
    aria-label="${book.title}, ${done}% complete" style="--light:${light}%;--book-height:${[161,174,165,182,169][index % 5]}px">
    <span class="binding" aria-hidden="true"></span><strong>${book.title}</strong>
    <span class="spine-value">${status}</span>
  </button>`;
}

function progressBar(book) {
  const page = state.shelf[book.id];
  const done = percent(book, page);
  return `<div class="progress-copy"><span>Page ${page} of ${book.total}</span><strong>${done}% complete</strong></div>
    <div class="progress" role="progressbar" aria-label="${book.title} reading progress" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-bar" style="width:${done}%"></div>
    </div>`;
}

function home() {
  const shelf = Object.keys(state.shelf).map(id => books[id]);
  const preview = shelf.slice(0, 5);
  const shelfCount = preview.length < shelf.length
    ? `${preview.length} of ${shelf.length} books`
    : `${shelf.length} ${shelf.length === 1 ? 'book' : 'books'}`;
  const selected = books[state.selected];
  const current = selected && category(selected) !== 'finished' ? selected : shelf.find(book => category(book) !== 'finished');
  const stats = monthlyStats(new Date());
  const pending = state.sessions.filter(item => item.after === null).length;
  return `<section class="hero" aria-labelledby="home-title">
    <div><p class="eyebrow">Your reading journal</p><h1 id="home-title">Bookshelf</h1><p>A little reading, every day.</p></div>
    <div class="hero-art" aria-hidden="true">
      <svg class="hero-stars" viewBox="0 0 100 92" preserveAspectRatio="none">
        <path d="M28 13 30 19 36 21 30 23 28 29 26 23 20 21 26 19Z M58 2 59.5 6.5 64 8 59.5 9.5 58 14 56.5 9.5 52 8 56.5 6.5Z" fill="none" stroke="currentColor" stroke-width="1.2"/>
        <path d="M77 24 78.5 28.5 83 30 78.5 31.5 77 36 75.5 31.5 71 30 75.5 28.5Z" fill="currentColor"/>
      </svg>
      <span class="hero-book"></span>
    </div>
  </section>
  <div class="dashboard">
    <section class="card panel reading-panel" aria-labelledby="reading-now">
      <p id="reading-now" class="eyebrow">Reading now</p>
      ${current ? `<div class="book-row">${cover(current)}<div><h2>${current.title}</h2><p class="small subtle">${current.author}</p></div></div>
        ${progressBar(current)}<a class="btn btn-primary w-100" href="#setup/${current.id}">Start reading session</a>`
      : '<p class="subtle my-3">All books are finished.</p><a class="btn btn-primary w-100" href="#add">Add a book</a>'}
    </section>
    <section class="card panel" aria-labelledby="shelf-preview">
      <div class="panel-head d-flex justify-content-between align-items-center"><div><h2 id="shelf-preview">Your shelf</h2><p class="subtle small">${shelfCount}</p></div>
      ${detailLink('shelf', 'View all books')}</div>
      <div class="shelf-window preview">
        <div class="spines">${preview.map(spine).join('')}</div>
      </div>
      <div class="legend" aria-label="Spines darken as you read"><span><i></i>To-read</span><span><i></i>In progress</span><span><i></i>Finished</span></div>
    </section>
    <section class="card panel" aria-labelledby="month-preview">
      <div class="panel-head d-flex justify-content-between align-items-center"><h2 id="month-preview">This month</h2>${detailLink('insights', 'Insights')}</div>
      <div class="metric-grid two-metrics">${metric(stats.pages, 'Pages read')}${metric(streak(), 'Day streak')}</div>
      ${pending ? `<a class="btn btn-light mt-3 w-100" href="#insights">${pending} ${pending === 1 ? 'session needs' : 'sessions need'} a progress update${chevron('forward')}</a>` : ''}
    </section>
  </div>`;
}

function shelfView() {
  const shelf = Object.keys(state.shelf).map(id => books[id]);
  const visible = shelf.filter(book => filter === 'all' || category(book) === filter);
  return `${header('Full bookshelf', 'Pick a book to see its progress or start a session.', backLink('home', 'Back to home'))}
  <section class="card panel">
    <div class="filters" role="group" aria-label="Filter books">${Object.entries(filters).map(([key, label]) =>
      `<button class="btn ${key === filter ? 'btn-primary' : 'btn-light'}" type="button" data-action="filter" data-value="${key}" aria-pressed="${key === filter}">${label}</button>`).join('')}</div>
    <p class="subtle small mb-3">${visible.length} of ${shelf.length} books</p>
    ${visible.length ? `<div class="shelf-window all-shelves">${visible.map(spine).join('')}</div>` : '<p class="subtle small">No books in this category yet.</p>'}
  </section>`;
}

function addView() {
  return `${header('Add a book', 'Choose a book to place on your shelf.', backLink('home', 'Back to home'))}
    <label for="search" class="form-label">Search the catalog</label>
    <div class="input-group search-field">
      <div class="input-group-prepend" aria-hidden="true"><span class="input-group-text">
        <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4.5 4.5"/></svg>
      </span></div>
      <input id="search" type="search" class="form-control" placeholder="Title, author, or genre">
    </div>
    <div id="catalog" class="catalog"></div>`;
}

function showCatalog(query = '') {
  const items = catalog.filter(book => `${book.title} ${book.author} ${book.genre}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  document.querySelector('#catalog').innerHTML = items.length ? items.map(book => {
    const onShelf = Object.hasOwn(state.shelf, book.id);
    return `<article class="card panel catalog-item"><div class="book-row">${cover(book)}<div><h3>${book.title}</h3>
      <p class="small subtle">${book.author}</p><p class="small subtle">${book.genre} · ${book.total} pages</p></div></div>
      <button class="btn ${onShelf ? 'btn-outline-primary' : 'btn-primary'}" type="button" data-action="add" data-value="${book.id}"
        aria-label="${onShelf ? 'Already added' : 'Add'} ${book.title}" ${onShelf ? 'disabled' : ''}>${onShelf ? 'On shelf' : 'Add'}</button></article>`;
  }).join('') : '<p class="card panel subtle">No titles match that search.</p>';
}

function bookView(book) {
  const status = category(book);
  return `<div class="narrow">
    ${header(book.title, book.author, backLink('shelf', 'Back to bookshelf'))}
    <section class="card panel book-progress">
      <p class="eyebrow">${filters[status]}</p><h2>Reading progress</h2>
      ${progressBar(book)}
      <div class="actions">
        ${status === 'finished' ? '' : `<a class="btn btn-primary" href="#setup/${book.id}">Start reading session</a>`}
        <a class="btn btn-outline-primary" href="#update/${book.id}">Update progress</a>
      </div>
    </section>
  </div>`;
}

function readingPace() {
  const readings = state.sessions.filter(item => item.after !== null && item.seconds >= 60 && pagesRead(item) > 0);
  const seconds = readings.reduce((sum, item) => sum + item.seconds, 0);
  return seconds ? readings.reduce((sum, item) => sum + pagesRead(item), 0) / seconds * 60 : 0;
}

function setupView(book) {
  const options = Object.keys(state.shelf).map(id => books[id]).filter(item => category(item) !== 'finished');
  return `<div class="narrow">
    ${header('Session setup', 'Make a little time for a book.', backLink('home', 'Back to home'))}
    <form class="card panel" data-form="setup">
      <div class="form-group"><label for="read-book" class="form-label">Book</label><select id="read-book" class="custom-select" name="book">
        ${options.map(item => `<option value="${item.id}" ${item.id === book.id ? 'selected' : ''}>${item.title}</option>`).join('')}
      </select></div>
      <div class="form-group"><label for="goal-type" class="form-label">Goal type</label><select id="goal-type" class="custom-select" name="type">
        <option value="time">Time goal</option><option value="pages">Page goal</option>
      </select></div>
      <div class="form-group"><label for="goal" id="goal-label" class="form-label">Minutes to read</label>
        <input id="goal" class="form-control" type="number" name="goal" value="25" min="1" max="180" required aria-describedby="pace-note">
        <span class="field-note" id="pace-note" aria-live="polite"></span>
      </div>
      <div class="custom-control custom-switch switch-row">
        <input id="focus-mode" class="custom-control-input" type="checkbox" name="focus" aria-describedby="focus-note">
        <label class="custom-control-label" for="focus-mode">Focus mode</label>
        <p class="small subtle" id="focus-note">Hides notifications and locks apps during your session.</p>
      </div>
      <div class="actions"><button type="submit" class="btn btn-primary w-100">Start session</button></div>
    </form>
  </div>`;
}

function reflectGoal(changeType = false) {
  const form = document.querySelector('[data-form="setup"]');
  const type = form.elements.type.value;
  const chosen = books[form.elements.book.value];
  const remaining = chosen.total - state.shelf[chosen.id];
  const goal = form.elements.goal;
  goal.max = type === 'time' ? 180 : remaining;
  document.querySelector('#goal-label').textContent = type === 'time' ? 'Minutes to read' : 'Pages to read';
  if (changeType) goal.value = type === 'time' ? 25 : Math.min(20, remaining);
  if (type === 'pages' && Number(goal.value) > remaining) goal.value = remaining;
  const pace = readingPace();
  let note = 'A reading estimate will appear after you log a session with pages and reading time.';
  if (pace && goal.validity.valid) {
    note = type === 'time'
      ? `At your recent pace, about ${Math.min(remaining, Math.max(1, Math.round(pace * Number(goal.value))))} pages.`
      : `At your recent pace, about ${Math.max(1, Math.round(Number(goal.value) / pace))} minutes.`;
  }
  document.querySelector('#pace-note').textContent = note;
}

function elapsed(active, now = Date.now()) {
  return Math.max(0, active.accumulated + (active.runningSince === null ? 0 : now - active.runningSince));
}

function timerView(active) {
  const book = books[active.book];
  const paused = active.runningSince === null;
  return `<div class="narrow">
    ${header(active.focus ? 'Focused session' : 'Reading session', active.type === 'time' ? `Time goal · ${active.goal} minutes` : `Page goal · ${active.goal} pages`)}
    <section class="card panel timer-panel">
      <p class="eyebrow">Reading now</p><h2>${book.title}</h2><p class="subtle small">${book.author}</p>
      <div class="timer-dial" style="--arc:0%"><div class="timer-face"><span class="timer-number" role="timer"></span>
        <span class="subtle small">${active.type === 'time' ? 'Time remaining' : 'Time elapsed'}</span></div></div>
      <p class="reading-state badge badge-pill${paused ? ' paused' : ''}">${paused ? 'Session paused' : 'Session in progress'}</p>
      <div class="actions">${button(paused ? 'Resume' : 'Pause', 'toggle', 'outline-primary')}${button('Finish session', 'finish')}</div>
    </section>
  </div>`;
}

function tick() {
  const digits = document.querySelector('.timer-number');
  const active = state.active;
  if (!digits || !active || active.endedAt) return;
  const duration = elapsed(active);
  const timed = active.type === 'time';
  const goal = active.goal * 60;
  const seconds = timed ? Math.max(0, Math.ceil(goal - duration / 1000)) : Math.floor(duration / 1000);
  const formatted = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  digits.textContent = formatted;
  document.querySelector('.timer-dial').style.setProperty('--arc', timed ? `${Math.min(100, duration / (goal * 10))}%` : '0%');
  if (timed && !seconds && active.runningSince !== null) finishSession();
}

function finishSession() {
  const active = state.active;
  if (!active || active.endedAt) return;
  const endedAt = Date.now();
  const seconds = Math.round(elapsed(active, endedAt) / 1000);
  const capped = active.type === 'time' ? Math.min(seconds, active.goal * 60) : seconds;
  if (save({ ...state, active: { ...active, endedAt, seconds: capped, runningSince: null } })) go('log');
}

function progressView(book, mode, entry) {
  const page = state.shelf[book.id];
  const session = mode !== 'update';
  const time = session ? formatTime(entry.seconds) : '';
  return `<div class="narrow">
    ${header(session ? 'Log your progress' : 'Update progress', session ? `${book.title} · ${time} reading` : book.title,
      mode === 'late' ? backLink('insights', 'Back to insights') : mode === 'update' ? backLink(`book/${book.id}`, 'Back to book') : '')}
    <form class="card panel${session ? ' session-log' : ''}" data-form="progress" data-mode="${mode}" data-book="${book.id}" data-session="${entry?.id ?? ''}">
      <div class="form-group"><label for="unit" class="form-label">Log by</label><select id="unit" name="unit" class="custom-select">
        <option value="page">Page number</option><option value="percent">Percentage</option></select></div>
      <div class="form-group"><label for="position" id="position-label" class="form-label">Page you stopped on</label>
        <input id="position" class="form-control" name="position" type="number" value="${page}" min="${session ? page : 0}" max="${book.total}" step="1" required aria-describedby="current-progress">
        <span id="current-progress" class="field-note">Saved progress: page ${page} of ${book.total} (${percent(book, page)}%).</span>
      </div>
      <div class="actions">
        <button type="submit" class="btn btn-primary">Save progress</button>
        ${mode === 'log' ? button('Skip for now', 'skip', 'outline-primary') : ''}
      </div>
    </form>
  </div>`;
}

function reflectUnit(form) {
  const book = books[form.dataset.book];
  const page = state.shelf[book.id];
  const isPercent = form.elements.unit.value === 'percent';
  const input = form.elements.position;
  document.querySelector('#position-label').textContent = isPercent ? 'Percentage complete' : 'Page you stopped on';
  input.max = isPercent ? 100 : book.total;
  input.min = form.dataset.mode === 'update' ? 0 : isPercent ? percent(book, page) : page;
  input.value = isPercent ? percent(book, page) : page;
}

function recordProgress(book, page, mode, sessionId = '') {
  const before = state.shelf[book.id];
  const next = { ...state, selected: book.id, shelf: { ...state.shelf, [book.id]: page ?? before } };
  if (mode === 'update') {
    if (save(next)) {
      go(`book/${book.id}`);
      announce('Reading progress updated.');
    }
    return;
  }
  const active = state.active;
  const session = mode === 'late'
    ? { ...state.sessions.find(item => item.id === sessionId), before, after: page }
    : { id: String(active.endedAt), book: book.id, date: active.endedAt, seconds: active.seconds, before, after: page };
  if (mode === 'late') next.sessions = state.sessions.map(item => item.id === session.id ? session : item);
  else {
    next.sessions = [session, ...state.sessions];
    next.active = null;
  }
  if (save(next)) go(`summary/${session.id}`);
}

function metric(value, label, tone = '') {
  return `<div class="metric${tone ? ` ${tone}` : ''}"><strong>${value}</strong><span>${label}</span></div>`;
}

function summaryView(entry) {
  const book = books[entry.book];
  const pending = entry.after === null;
  const change = pending ? '—' : `+${percent(book, entry.after) - percent(book, entry.before)} pts`;
  const badge = pending ? '' : entry.after === book.total && entry.before < book.total ? 'Milestone earned · Book finished'
    : entry.before < book.total / 2 && entry.after >= book.total / 2 ? 'Milestone earned · Halfway there' : '';
  return `<div class="narrow">
    ${header('Session complete', book.title)}
    <section class="card panel">
      <div class="metric-grid metric-tiles recap-metrics">${metric(formatTime(entry.seconds), 'Time read')}${metric(pending ? '—' : pagesRead(entry), 'Pages read')}${metric(change, 'Percentage change')}</div>
      <p class="alert alert-warning notice"><strong>${streak()} day reading streak</strong>${badge ? `<br>${badge}` : ''}</p>
      ${pending ? '<p class="subtle">Session saved. You can log its progress later from Insights.</p>' : progressBar(book)}
      <div class="actions recap-actions">
        <a class="btn btn-primary w-100" href="#home">Back to bookshelf</a>
        <a class="btn btn-outline-primary w-100" href="#insights">View insights</a>
      </div>
    </section>
  </div>`;
}

function readingHabits() {
  const sessionCount = state.sessions.length;
  const totalSeconds = state.sessions.reduce((total, session) => total + session.seconds, 0);
  const averageSession = sessionCount ? formatTime(Math.round(totalSeconds / sessionCount)) : '—';
  const pace = readingPace();
  const pagesPerHour = pace ? Math.round(pace * 60) || '&lt;1' : '—';
  return `<section class="card panel insight-habits">
    <h2>Reading habits</h2>
    <div class="metric-grid metric-tiles two-metrics mt-3">${metric(averageSession, 'Average session')}${metric(pagesPerHour, 'Pages per hour')}</div>
    <p class="field-note">${pace ? 'Pace uses sessions with at least a minute and one page read.' : 'Log at least one page in a session of a minute or longer to see your pace.'}</p>
  </section>`;
}

function bookshelfStatus() {
  const shelf = Object.keys(state.shelf).map(id => books[id]).filter(Boolean);
  const counts = { unread: 0, reading: 0, finished: 0 };
  for (const book of shelf) counts[category(book)]++;
  const breakdown = Object.entries(counts);
  return `<section class="card panel insight-shelf">
    <div class="panel-head d-flex justify-content-between align-items-center">
      <h2>Bookshelf status</h2><span class="small subtle">${shelf.length} ${shelf.length === 1 ? 'book' : 'books'}</span>
    </div>
    ${shelf.length ? `<div class="progress shelf-status-bar" aria-hidden="true">${breakdown.map(([key, count]) =>
      `<div class="progress-bar status-${key}" style="width:${count / shelf.length * 100}%"></div>`).join('')}</div>` : ''}
    <div class="metric-grid metric-tiles shelf-metrics">${breakdown.map(([key, count]) =>
      metric(count, filters[key], `status-${key}`)).join('')}</div>
  </section>`;
}

function insights() {
  const today = new Date();
  const stats = monthlyStats(today);
  const months = [3, 2, 1, 0].map(offset => new Date(today.getFullYear(), today.getMonth() - offset, 1));
  const values = months.map(date => monthlyStats(date).pages);
  const max = Math.max(1, ...values);
  const pending = state.sessions.filter(item => item.after === null);
  const recent = [...pending, ...state.sessions.filter(item => item.after !== null).slice(0, 5)];
  return `${header('Insights', 'See how your reading adds up.', backLink('home', 'Back to home'))}
    <section class="card panel insight-overview"><div class="panel-head d-flex justify-content-between align-items-center"><h2>This month</h2><span class="subtle small">${monthLabel.format(today)}</span></div>
      <div class="metric-grid metric-tiles">${metric(stats.pages, 'Pages read')}${metric(stats.count, 'Sessions')}${metric(formatTime(stats.seconds), 'Reading time')}</div>
      <p class="field-note">Includes sample sessions so you can try the prototype with an existing reading history.</p>
    </section>
    <div class="insights-grid">
      ${readingHabits()}
      <section class="card panel"><h2>Monthly reading</h2><p class="subtle small">Pages logged over the last four months</p>
        <div class="chart">${months.map((date, index) => `<div><strong>${values[index]}</strong><div class="bar-track" aria-hidden="true"><i style="height:${values[index] / max * 100}%"></i></div><span class="small">${shortMonth.format(date)}</span></div>`).join('')}</div>
      </section>
      <section class="card panel"><div class="panel-head d-flex justify-content-between align-items-center"><h2>Recent sessions</h2><span class="subtle small">${streak()} day streak</span></div>
        <ul class="session-list list-group list-group-flush">${recent.map(entry => `<li class="list-group-item d-flex justify-content-between align-items-center"><div><strong>${books[entry.book].title}</strong><br><span class="small subtle">${shortDate.format(entry.date)} · ${formatTime(entry.seconds)} · ${entry.after === null ? 'Progress pending' : `${pagesRead(entry)} pages`}</span></div>
          ${detailLink(`${entry.after === null ? 'late' : 'summary'}/${entry.id}`, entry.after === null ? 'Log progress' : 'View recap')}</li>`).join('')}</ul>
      </section>
      ${bookshelfStatus()}
    </div>`;
}

function go(route) {
  if (location.hash === `#${route}`) render();
  else location.hash = route;
}

function render() {
  const requested = location.hash.slice(1) || 'home';
  const active = state.active;
  const route = active ? active.endedAt ? 'log' : 'timer' : requested;
  const [page, id] = route.split('/');
  const book = Object.hasOwn(state.shelf, id) ? books[id] : null;
  const entry = state.sessions.find(item => item.id === id);
  const views = {
    home, shelf: shelfView, add: addView, insights,
    book: () => book && bookView(book),
    setup: () => book && category(book) !== 'finished' && setupView(book),
    timer: () => active && timerView(active),
    log: () => active && progressView(books[active.book], 'log', active),
    update: () => book && progressView(book, 'update'),
    late: () => entry?.after === null && progressView(books[entry.book], 'late', entry),
    summary: () => entry && summaryView(entry)
  };
  const view = Object.hasOwn(views, page) ? views[page]() : null;
  main.innerHTML = view || home();
  const current = view ? page : 'home';
  const inSession = current === 'timer' || current === 'log';
  document.body.classList.toggle('session-active', inSession);
  document.body.classList.toggle('focus-active', current === 'timer' && active.focus);
  const section = ['book', 'update'].includes(current) ? 'shelf' : current === 'late' ? 'insights' : current;
  for (const link of document.querySelectorAll('.main-nav a')) {
    const isCurrent = link.hash === `#${section}`;
    link.classList.toggle('active', isCurrent);
    if (isCurrent) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (current === 'add') showCatalog();
  if (current === 'setup') reflectGoal();
  if (route !== lastRoute) {
    if (lastRoute) {
      main.scrollTop = 0;
      main.focus({ preventScroll: true });
    }
    lastRoute = route;
  }
  if (current === 'timer') tick();
}

document.addEventListener('click', event => {
  const control = event.target.closest('button[data-go],button[data-action]');
  if (!control) return;
  if (control.dataset.go) {
    go(control.dataset.go);
    return;
  }
  const { action, value } = control.dataset;
  switch (action) {
    case 'filter':
      filter = value;
      render();
      main.querySelector(`[data-value="${value}"]`).focus({ preventScroll: true });
      break;
    case 'add':
      if (!Object.hasOwn(state.shelf, value) && save({ ...state, shelf: { [value]: 0, ...state.shelf } })) {
        filter = 'all';
        go(`book/${value}`);
        announce(`${books[value].title} added to your shelf.`);
      }
      break;
    case 'toggle': {
      const active = state.active;
      const now = Date.now();
      const runningSince = active.runningSince === null ? now : null;
      if (save({ ...state, active: { ...active, accumulated: elapsed(active, now), runningSince } })) {
        render();
        main.querySelector('[data-action="toggle"]')?.focus();
      }
      break;
    }
    case 'finish':
      finishSession();
      break;
    case 'skip':
      recordProgress(books[state.active.book], null, 'log');
      break;
  }
});

main.addEventListener('input', event => {
  if (event.target.id === 'search') showCatalog(event.target.value);
  if (event.target.id === 'goal') reflectGoal();
});

main.addEventListener('change', event => {
  if (event.target.id === 'goal-type' || event.target.id === 'read-book') reflectGoal(event.target.id === 'goal-type');
  if (event.target.id === 'unit') reflectUnit(event.target.form);
});

main.addEventListener('submit', event => {
  const form = event.target;
  if (!form.dataset.form) return;
  event.preventDefault();
  const data = new FormData(form);
  if (form.dataset.form === 'setup') {
    const active = { book: data.get('book'), type: data.get('type'), goal: Number(data.get('goal')),
      focus: data.has('focus'), accumulated: 0, runningSince: Date.now(), endedAt: null };
    if (save({ ...state, selected: active.book, active })) go('timer');
    return;
  }
  const book = books[form.dataset.book];
  const current = state.shelf[book.id];
  const position = Number(data.get('position'));
  const isPercent = data.get('unit') === 'percent';
  let page = position;
  if (isPercent) {
    page = position === percent(book, current) ? current : Math.round(position / 100 * book.total);
  }
  if (form.dataset.mode !== 'update') page = Math.max(current, page);
  recordProgress(book, page, form.dataset.mode, form.dataset.session);
});

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
window.addEventListener('hashchange', render);
setInterval(tick, 250);
render();
