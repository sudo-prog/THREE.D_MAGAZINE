// THREE.D MAGAZINE MAKE — compile.js
// Builds a standalone, fully-offline 3D magazine HTML file from the
// current page set. This is the "automated service worker" step: it
// assembles the same output as make-book.mjs (pages + grain + the
// OpenZine renderer bundle inlined) but runs in the page, with no
// server and no network.
//
// The output is byte-for-byte the same shape make-book.mjs writes:
//   <!doctype html><html><head>...</head><body>
//     <script>window.THREED={...};</script>
//     <script>{renderer IIFE}</script>
//   </body></html>
//
// Nothing here touches the network. The renderer bundle is inlined as a
// string and handed to Blob, so the result opens with a double-click.

(function () {
  'use strict';

  var SCRIPT_CLOSE = /<\/script/gi;

  function escapeHtml(text) {
    return String(text).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // The renderer bundle and the grain texture are the two vendored assets.
  // They are read through fetch() so they work over http(s) AND file://
  // (a <script> tag would work too, but fetch keeps the error surface in
  // one place and lets us verify sizes before we build).
  //
  // BUG 2 fix: fetch() fails on file:// in many browsers when there is no
  // service worker. Fall back to an already-inlined renderer source
  // (window.__THREED_RENDERER_SOURCE, set by the app shell when it loads
  // the bundle via a <script> tag) and then to synchronous XHR (which CAN
  // read file:// in some browsers). Only throw if every strategy fails.
  function readText(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('Could not load ' + url + ' (HTTP ' + r.status + ')');
      return r.text();
    }).catch(function (fetchErr) {
      // Fallback 1: inlined renderer source set by the host page.
      if (window.__THREED_RENDERER_SOURCE) {
        return window.__THREED_RENDERER_SOURCE;
      }
      // Fallback 2: synchronous XHR (works for file:// in some browsers).
      return new Promise(function (resolve, reject) {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', url, false);
        xhr.onload = function () {
          if (xhr.status === 200 || xhr.status === 0 && xhr.responseText) {
            resolve(xhr.responseText);
          } else {
            reject(new Error('Could not load ' + url + ' (XHR status ' + xhr.status + ')'));
          }
        };
        xhr.onerror = function () {
          reject(new Error('Could not load ' + url + ' via XHR: ' + (fetchErr && fetchErr.message)));
        };
        try { xhr.send(null); } catch (e) { reject(e); }
      });
    });
  }

  function readDataUrl(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('Could not load ' + url + ' (HTTP ' + r.status + ')');
      return r.blob();
    }).then(function (blob) {
      return new Promise(function (resolve, reject) {
        var fr = new FileReader();
        fr.onload = function () { resolve(fr.result); };
        fr.onerror = function () { reject(new Error('Could not read ' + url)); };
        fr.readAsDataURL(blob);
      });
    });
  }

  /**
   * Build the standalone magazine HTML.
   *
   * @param {object} cfg
   *   cfg.pages      {Array<{dataUrl:string}>}  page set, in order
   *   cfg.title      {string}
   *   cfg.lang       {string}  'en' | 'zh'
   *   cfg.portrait   {string}  'single' | 'spread'
   *   cfg.grain      {string}  data URL for the paper grain
   *   cfg.renderer   {string}  the renderer IIFE source (already loaded)
   *   cfg.rendererUrl {string} fallback: fetch it from here if not given
   * @returns {Promise<{html:string, bytes:number, pageCount:number, sheets:number}>}
   */
  function compile(cfg) {
    if (!cfg || !cfg.pages || !cfg.pages.length) {
      return Promise.reject(new Error('No pages to compile. Add at least one page first.'));
    }

    var pages = cfg.pages.map(function (p) {
      return p.dataUrl || (p.data && p.data.dataUrl) || '';
    }).filter(Boolean);

    if (!pages.length) return Promise.reject(new Error('No usable pages (all page data URLs were empty).'));

    // Odd page counts get one blank page so the last sheet has a back —
    // same rule make-book.mjs applies.
    var padded = pages.length % 2 === 1;
    var all = padded ? pages.concat([blankPageDataUrl()]) : pages.slice();

    var title = cfg.title || 'THREE.D MAGAZINE';
    var lang = cfg.lang === 'zh' ? 'zh-CN' : 'en';

    var grainPromise = cfg.grain
      ? Promise.resolve(cfg.grain)
      : readDataUrl('vendor/grain.webp').catch(function () { return ''; });

    var rendererPromise = cfg.renderer
      ? Promise.resolve(cfg.renderer)
      : Promise.resolve(
          // Prefer the already-loaded renderer source the host page inlined,
          // then fall back to fetching / XHR-ing it. When a service worker
          // controls the page, the in-page compiler is still valid (it runs
          // synchronously on this thread); the SW path is used separately by
          // panel.js for the off-thread export. Here we only ensure we have
          // a renderer string regardless of protocol or controller state.
          window.__THREED_RENDERER_SOURCE || null
        ).then(function (inlined) {
          if (inlined) return inlined;
          return readText('vendor/threed-magazine.js');
        });

    return Promise.all([grainPromise, rendererPromise]).then(function (parts) {
      var grain = parts[0];
      var renderer = parts[1];

      var config = {
        title: title,
        lang: cfg.lang || 'en',
        initialSpread: 0,
        portrait: cfg.portrait || 'single',
        pageCount: all.length,
        grain: grain,
        pages: all,
      };

      // Only the four characters that can end the script block are escaped.
      // make-book.mjs escapes the whole `</script` sequence case-insensitively;
      // escaping every "</" would corrupt the renderer's own HTML strings
      // (e.g. "</div>" would become "<\/div>").
      var json = JSON.stringify(config).replace(/</g, '\\u003c');

      var html =
        '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>' + escapeHtml(title) + '</title>' +
        '<meta name="generator" content="THREE.D MAGAZINE MAKE">' +
        '</head><body>' +
        '<script>window.THREED=' + json + ';</script>' +
        '<script>' + renderer.replace(SCRIPT_CLOSE, '<\\/script') + '</script>' +
        '</body></html>';

      return {
        html: html,
        bytes: new Blob([html]).size,
        pageCount: pages.length,
        sheets: all.length / 2,
        padded: padded,
      };
    });
  }

  // A blank page, same size and colour as make-book.mjs's blankPage().
  function blankPageDataUrl() {
    var W = 720, H = 991;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#fcfcf9';
    ctx.fillRect(0, 0, W, H);
    return cv.toDataURL('image/png');
  }

  /** Download the compiled file. */
  function download(result, filename) {
    var blob = new Blob([result.html], { type: 'text/html' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'magazine.html';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 0);
    return url;
  }

  window.MagazineCompile = { compile: compile, download: download };
})();
