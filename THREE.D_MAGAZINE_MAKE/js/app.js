// THREE.D MAGAZINE MAKE — app.js
// Main entry: wire up all modules

(function() {
  'use strict';

  // Seed demo pages when ?test=1 in URL (runs AFTER _restore so pages survive)
  State._restore();

  if (window.location.search.includes('test=1')) {
    (function seedDemoPages() {
      localStorage.removeItem('threed-magazine-make-pages');
      State.pages = [];
      for (var n = 1; n <= 4; n++) {
        var c = document.createElement('canvas'); c.width = 720; c.height = 991;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fcfcf9'; ctx.fillRect(0, 0, 720, 991);
        ctx.fillStyle = '#1c1c1e'; ctx.textAlign = 'center'; ctx.font = '600 44px -apple-system, sans-serif';
        ctx.fillText('Demo Page ' + n, 360, 500);
        var dataUrl = c.toDataURL('image/png');
        State.pages.push({
          id: 'demo-' + n,
          name: 'Demo Page ' + n,
          dataUrl: dataUrl,
          rotation: 0,
          crop: null,
          filters: { brightness: 0, contrast: 0, saturation: 0, warmth: 0, tint: 0, preset: 'original' },
          markup: null
        });
      }
      State.currentIndex = 0;
      State._emit('change');
      if (typeof renderReader === 'function') renderReader();
      if (typeof updatePageBadge === 'function') updatePageBadge();
      console.log('[test] Seeded 4 demo pages → State.pageCount =', State.pageCount);
    })();
  }

  // Defer all init until DOM is ready — scripts are in <head>, so body
  // elements don't exist when this IIFE first runs. setupImportInputs()
  // in import.js doesn't null-guard its querySelector results, so calling
  // it before parse completion throws "Cannot read properties of null".
  function runInits() {
    initReader();
    initCanvas();
    initPanel();
    initEditor();
    initAssemble();
    initPlayer();
    setupImportInputs();

    document.body.setAttribute('data-appjs-stage', 'init-done');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runInits);
  } else {
    runInits();
  }

  var iframe = document.getElementById('book-iframe');
  if (iframe) iframe.hidden = true;

  var title = document.getElementById('title');
  if (title) {
    title.addEventListener('click', function() { toggleSidePanel(); });
  }

  var panelBtn = document.getElementById('btn-panel');
  if (panelBtn) {
    panelBtn.addEventListener('click', function() { toggleSidePanel(); });
  }

  var gridBtn = document.getElementById('btn-grid');
  if (gridBtn) {
    gridBtn.addEventListener('click', function() { toggleCanvasMode(); });
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
      navigator.serviceWorker.register('sw.js').then(function(reg) {
        console.log('SW registered:', reg.scope);
      }).catch(function(err) {
        console.log('SW registration failed:', err);
      });
    });
  }

  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.classList.add('dark');
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
    if (e.matches) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  });


  // Auto-enter modes based on URL hash for testing
  var hash = window.location.hash.substring(1);
  if (hash) {
    setTimeout(function() {
      if (hash === 'grid') {
        toggleCanvasMode();
      } else if (hash === 'panel') {
        toggleSidePanel();
      } else if (hash === 'editor') {
        if (State.pageCount > 0) openEditor(0, 'rotate');
      } else if (hash === 'book') {
        startAssembleAnimation();
      } else if (hash === 'spread') {
        setReaderLayout('spread');
      }
    }, 500);
  }

  // Re-render everything once all modules are wired
  setTimeout(function () {
    if (typeof renderReader === 'function') renderReader();
    if (typeof renderPageCanvas === 'function') renderPageCanvas();
    if (typeof renderPanel === 'function') renderPanel();
    if (typeof updatePageBadge === 'function') updatePageBadge();
  }, 120);
})();
