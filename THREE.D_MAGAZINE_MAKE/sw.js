// THREE.D MAGAZINE MAKE — service worker
//
// Two jobs:
//   1. Offline shell: cache every asset the app needs so it boots with
//      no network at all (including the renderer bundle and pdf.js).
//   2. Automated compiler: when the page asks for `?compile=1` the worker
//      builds a standalone magazine HTML file from the posted page set and
//      answers with a download. This is the "service worker compiles the
//      document" path — it runs in the worker, off the main thread.
//
// Cache-busting: bump CACHE_VERSION whenever an asset changes or the
// install list will serve stale files.
var CACHE_VERSION = 'threed-magazine-make-v3';

// Everything the app needs to boot offline.
var SHELL = [
  'index.html',
  'manifest.json',
  'sw.js',
  'css/app.css',
  'css/editor.css',
  'js/state.js',
  'js/import.js',
  'js/reader.js',
  'js/canvas.js',
  'js/panel.js',
  'js/editor.js',
  'js/assemble.js',
  'js/player.js',
  'js/compile.js',
  'js/app.js',
  'player',
  'vendor/grain.webp',
  'vendor/threed-magazine.js',
  'vendor/pdfjs/pdf.min.mjs',
  'vendor/pdfjs/pdf.worker.min.mjs'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      // addAll() is atomic: if any asset 404s nothing is cached. Fall back
      // to per-file add() so one missing optional asset cannot break the
      // whole install.
      return cache.addAll(SHELL).then(function () {
        return true;
      }).catch(function (err) {
        console.warn('[sw] addAll failed, falling back to per-file:', err);
        return Promise.all(SHELL.map(function (url) {
          return cache.add(url).catch(function (e) {
            console.warn('[sw] could not cache', url, e.message || e);
          });
        }));
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        if (name !== CACHE_VERSION) return caches.delete(name);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// ---- automated compiler -------------------------------------------------

var SCRIPT_CLOSE = /<\/script/gi;

function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

// A blank page, byte-compatible with make-book.mjs's blankPage(): a
// 720x991 PNG at #fcfcf9. Generated with an OffscreenCanvas so the worker
// needs no page data from the caller.
function makeBlankPage() {
  var W = 720, H = 991;
  var cv = new OffscreenCanvas(W, H);
  var ctx = cv.getContext('2d');
  ctx.fillStyle = '#fcfcf9';
  ctx.fillRect(0, 0, W, H);
  return cv.convertToBlob({ type: 'image/png' }).then(function (blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(new Error('could not encode blank page')); };
      fr.readAsDataURL(blob);
    });
  });
}

function buildMagazine(cfg, blankPage) {
  if (!cfg || !cfg.pages || !cfg.pages.length) {
    throw new Error('No pages supplied to the compiler.');
  }
  var pages = cfg.pages.filter(Boolean);
  var padded = pages.length % 2 === 1;
  var all = padded ? pages.concat([blankPage || '']) : pages.slice();
  if (padded && !blankPage) {
    throw new Error('Odd page count needs a blank page.');
  }

  var config = {
    title: cfg.title || 'THREE.D MAGAZINE',
    lang: cfg.lang === 'zh' ? 'zh' : 'en',
    initialSpread: 0,
    portrait: cfg.portrait === 'spread' ? 'spread' : 'single',
    pageCount: all.length,
    grain: cfg.grain || '',
    pages: all
  };

  var json = JSON.stringify(config).replace(/</g, '\\u003c');
  var lang = cfg.lang === 'zh' ? 'zh-CN' : 'en';

  return '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escapeHtml(config.title) + '</title>' +
    '<meta name="generator" content="THREE.D MAGAZINE MAKE">' +
    '</head><body>' +
    '<script>window.THREED=' + json + ';</script>' +
    '<script>' + String(cfg.renderer || '').replace(SCRIPT_CLOSE, '<\\/script') + '</script>' +
    '</body></html>';
}

// The renderer bundle is large (~640 KB); read it once per build.
function readRenderer(cache) {
  return cache.match('vendor/threed-magazine.js').then(function (resp) {
    if (resp) return resp.text();
    return fetch('vendor/threed-magazine.js').then(function (r) {
      if (!r.ok) throw new Error('renderer HTTP ' + r.status);
      return r.text();
    });
  });
}

function readGrainDataUrl(cache) {
  return cache.match('vendor/grain.webp').then(function (resp) {
    if (!resp) return '';
    return resp.blob();
  }).then(function (blob) {
    if (!blob) return '';
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { resolve(''); };
      fr.readAsDataURL(blob);
    });
  });
}

function handleCompile(request, url) {
  return request.clone().json().catch(function () {
    return { pages: [] };
  }).then(function (cfg) {
    var cache;
    return caches.open(CACHE_VERSION).then(function (c) {
      cache = c;
      return Promise.all([readRenderer(cache), readGrainDataUrl(cache)]);
    }).then(function (parts) {
      cfg.renderer = parts[0];
      if (!cfg.grain) cfg.grain = parts[1];
      // The blank page is generated here rather than supplied by the caller,
      // so an odd page count never fails.
      return makeBlankPage().then(function (blank) {
        return buildMagazine(cfg, blank);
      }).then(function (html) {
        return { html: html, cfg: cfg };
      });
    }).then(function (built) {
      var html = built.html;
      var cfg = built.cfg;
      var filename = (cfg.filename || 'magazine') + '.html';
      return new Response(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': String(new Blob([html]).size),
          'Content-Disposition': 'attachment; filename="' + filename + '"',
          'X-Magazine-Pages': String(cfg.pages.length),
          'X-Magazine-Sheets': String(Math.ceil(cfg.pages.length / 2))
        }
      });
    });
  }).catch(function (err) {
    return new Response('Compile failed: ' + err.message, {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  });
}

// ---- fetch routing ------------------------------------------------------

self.addEventListener('fetch', function (event) {
  var request = event.request;
  var url = new URL(request.url);

  // 1. The compiler endpoint: /?compile=1  (POST a JSON page set).
  //    Any pathname works so the app can call it from a subpath.
  if (url.origin === self.location.origin && url.searchParams.get('compile') === '1') {
    event.respondWith(handleCompile(request, url));
    return;
  }

  // 2. Same-origin GET/HEAD: cache-first, then network, then the app shell.
  if (request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        // Cache successful same-origin responses for next time.
        if (response && response.status === 200 && response.type === 'basic') {
          var copy = response.clone();
          caches.open(CACHE_VERSION).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        // Offline and not cached: fall back to the shell so the app still opens.
        if (request.mode === 'navigate') return caches.match('index.html');
        return caches.match(request);
      });
    })
  );
});
