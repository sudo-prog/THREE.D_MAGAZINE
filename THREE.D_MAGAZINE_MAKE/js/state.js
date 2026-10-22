// THREE.D MAGAZINE MAKE — state model, undo/redo, localStorage
//
// Pages model: Array of { id, name, dataUrl, rotation: 0|1|2|3, crop, filters, markup }
// rotation: 0=none, 1=90 CW, 2=180, 3=270 CW
// crop: { x, y, w, h } normalized [0..1] or null = full
// filters: { brightness, contrast, saturation, warmth, tint, preset }
// markup: data-url overlay canvas string

const STORAGE_KEY = 'threed-magazine-make-pages';
const MAX_STORAGE_BYTES = 8 * 1024 * 1024;

function makePage(dataUrl, name, width, height) {
  return {
    id: crypto.randomUUID(),
    name: name || 'Page',
    dataUrl,
    width: width || 0,
    height: height || 0,
    rotation: 0,
    crop: null,
    filters: {
      brightness: 0, contrast: 0, saturation: 0,
      warmth: 0, tint: 0,
      preset: 'original',
    },
    markup: null,
  };
}

function blankPage() {
  var canvas = document.createElement('canvas');
  var w = 720, h = Math.round(720 * 1.377);
  canvas.width = w; canvas.height = h;
  var ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fcfcf9';
  ctx.fillRect(0, 0, w, h);
  return makePage(canvas.toDataURL('image/png'), '(blank)');
}

const State = {
  pages: [],
  currentIndex: 0,
  _undo: [],
  _redo: [],

  _snapshot() {
    return JSON.parse(JSON.stringify(this.pages));
  },

  pushUndo(snapshot) {
    this._undo.push(snapshot);
    if (this._undo.length > 100) this._undo.shift();
    this._redo = [];
    this._persist();
  },

  undo() {
    if (!this._undo.length) return false;
    this._redo.push(this._snapshot());
    var prev = this._undo.pop();
    this.pages = JSON.parse(JSON.stringify(prev));
    this._emit('change');
    return true;
  },

  redo() {
    if (!this._redo.length) return false;
    this._undo.push(this._snapshot());
    var next = this._redo.pop();
    this.pages = JSON.parse(JSON.stringify(next));
    this._emit('change');
    return true;
  },

  addPage(page) {
    this.pushUndo(this._snapshot());
    this.pages.push(page);
    this._emit('change');
    return this.pages.length - 1;
  },

  insertPageAt(index, page) {
    this.pushUndo(this._snapshot());
    this.pages.splice(index, 0, page);
    this._emit('change');
    return index;
  },

  removePage(index) {
    this.pushUndo(this._snapshot());
    this.pages.splice(index, 1);
    if (this.currentIndex >= this.pages.length) this.currentIndex = this.pages.length - 1;
    this._emit('change');
  },

  movePage(from, to) {
    if (from === to || to < 0 || to > this.pages.length - 1) return false;
    this.pushUndo(this._snapshot());
    var page = this.pages.splice(from, 1)[0];
    this.pages.splice(to, 0, page);
    this._emit('change');
    return true;
  },

  duplicatePage(index) {
    var page = this.pages[index];
    if (!page) return -1;
    this.pushUndo(this._snapshot());
    var copy = JSON.parse(JSON.stringify(page));
    copy.id = crypto.randomUUID();
    copy.name = (copy.name || 'Page') + ' (copy)';
    this.pages.splice(index + 1, 0, copy);
    this._emit('change');
    return index + 1;
  },

  setPage(index, mutator) {
    if (!this.pages[index]) return;
    this.pushUndo(this._snapshot());
    mutator(this.pages[index]);
    this._emit('change');
  },

  rotatePage(index, dir) {
    dir = dir === undefined ? 1 : dir;
    if (!this.pages[index]) return;
    this.setPage(index, function(p) {
      p.rotation = ((p.rotation + dir) % 4 + 4) % 4;
    });
  },

  _handlers: new Map(),

  on(event, fn) {
    if (!this._handlers.has(event)) this._handlers.set(event, []);
    this._handlers.get(event).push(fn);
  },

  _emit(event) {
    var handlers = this._handlers.get(event);
    if (handlers) handlers.forEach(function(fn) { fn(); });
  },

  _persist() {
    try {
      var payload = JSON.stringify({ pages: this.pages, v: 1 });
      if (payload.length <= MAX_STORAGE_BYTES) {
        localStorage.setItem(STORAGE_KEY, payload);
      } else {
        console.warn('Storage capped at 8MB; trimming markup');
        this.pages.forEach(function(p) { p.markup = null; });
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ pages: this.pages, v: 1 }));
      }
    } catch(e) {
      console.warn('localStorage write failed:', e);
    }
  },

  _restore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      if (data.v && data.pages) {
        this.pages = data.pages;
        return true;
      }
    } catch(e) {
      console.warn('localStorage read failed:', e);
    }
    return false;
  },

  get pageCount() {
    return this.pages.length;
  },

  effectivePageCount() {
    return this.pages.length % 2 === 1 ? this.pages.length + 1 : this.pages.length;
  },

  toRendererConfig() {
    var config = {
      title: 'THREE.D MAGAZINE',
      lang: 'en',
      portrait: 'single',
      pageCount: this.pages.length,
      pages: this.pages.map(function(p) { return p.dataUrl; }),
    };
    return config;
  },
};

window.State = State;
window.blankPage = blankPage;
window.makePage = makePage;
