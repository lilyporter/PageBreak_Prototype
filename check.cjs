const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const handlers = {};
const status = {};
const element = {
  innerHTML: '', addEventListener() {}, focus() {}, querySelector() { return element; }
};
const stored = new Map();
const context = vm.createContext({
  document: {
    querySelector(selector) {
      if (selector === '#status') return status;
      if (selector === '.timer-number') return null;
      return element;
    },
    addEventListener(type, handler) { handlers[type] = handler; },
    querySelectorAll() { return []; },
    body: { classList: { toggle() {} } }
  },
  localStorage: {
    getItem: key => stored.get(key),
    setItem: (key, value) => stored.set(key, value)
  },
  location: { hash: '' },
  window: { addEventListener() {}, scrollTo() {} },
  setInterval() {}, setTimeout() {}, clearTimeout() {}
});

const source = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
vm.runInContext(source('catalog.js') + '\n' + source('app.js'), context);
const run = code => vm.runInContext(code, context);
const click = (action, value = '') => handlers.click({
  target: { closest: () => ({ dataset: { action, value } }) }
});

assert.match(element.innerHTML, /Jane Eyre, 12% complete/);
const originalSpine = run('spine(books.jane, 0)');
element.scrollTop = 450;
context.location.hash = '#shelf';
run('render()');
assert.equal(element.scrollTop, 0);
assert.match(element.innerHTML, /Full bookshelf/);
click('add', 'pride');
click('add', 'pride');
assert.equal(run('state.shelf.pride'), 0);
assert.equal(run('Object.keys(state.shelf).length'), 8);
assert.equal(run('category(books.pride)'), 'unread');

run("save({ ...state, active: { book: 'jane', type: 'time', goal: 25, accumulated: 0, runningSince: Date.now() - 120000, endedAt: null } })");
click('toggle');
assert.equal(run('state.active.runningSince'), null);
assert.equal(run('elapsed(state.active, Date.now() + 10000)'), run('state.active.accumulated'));
click('toggle');
click('finish');
assert.equal(run('state.active.seconds'), 120);
assert.match(run("progressView(books.jane, 'log', state.active)"), /Skip for now/);
run("recordProgress(books.jane, 275, 'log')");
assert.equal(run('pagesRead(state.sessions[0])'), 211);
assert.equal(run('percent(books.jane, state.shelf.jane)'), 52);
assert.notEqual(run('spine(books.jane, 0)'), originalSpine);
assert.ok(parseFloat(run('spine(books.jane, 0)').split('--light:')[1]) < parseFloat(originalSpine.split('--light:')[1]));
assert.equal(run('loadState().shelf.jane'), 275);
assert.match(run('summaryView(state.sessions[0])'), /Halfway there/);

run("save({ ...state, active: { book: 'jane', endedAt: Date.now() + 100, seconds: 300 } })");
click('skip');
assert.equal(run('state.sessions[0].after'), null);
assert.equal(run('state.shelf.jane'), 275);
assert.match(run('insights()'), /Progress pending/);
const sessionCount = run('state.sessions.length');
run("recordProgress(books.jane, 532, 'late', state.sessions[0].id)");
assert.equal(run('loadState().sessions[0].after'), 532);
assert.equal(run('state.sessions.length'), sessionCount);
assert.equal(run('category(books.jane)'), 'finished');
assert.match(run('summaryView(state.sessions[0])'), /Book finished/);

console.log('Passed catalog, timer pause/resume, progress, darker spine, reload, recap, and late logging checks.');
