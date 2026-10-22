// THREE.D MAGAZINE MAKE — assemble.js
// Play button -> assemble animation -> BOOK mode

var isAnimating = false;
var assembleOverlay = null;

var ASSEMBLE_CONFIG = {
  staggerDelay: 60,
  scaleDuration: 800,
  minTotal: 1500,
  ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
};

function startAssembleAnimation() {
  if (isAnimating || State.pageCount === 0) {
    if (document.getElementById('view-book').classList.contains('view-active')) {
      exitBookMode();
    }
    return;
  }
  isAnimating = true;

  var app = document.getElementById('stage');
  if (app) app.style.display = 'none';

  assembleOverlay = document.createElement('div');
  assembleOverlay.className = 'assemble-overlay';
  assembleOverlay.innerHTML = '<div class="spine-glow" id="spine-glow"></div>';
  document.body.appendChild(assembleOverlay);

  var pages = State.pages;
  var count = pages.length;
  var cols = 4;
  var cardW = 140, cardH = 200;
  var gap = 16;
  var startX = 80, startY = 80;

  pages.forEach(function(page, i) {
    var card = document.createElement('div');
    card.className = 'assemble-card';
    card.style.left = (startX + (i % cols) * (cardW + gap)) + 'px';
    card.style.top = (startY + Math.floor(i / cols) * (cardH + gap)) + 'px';
    var img = document.createElement('img');
    img.src = page.dataUrl;
    img.alt = 'Page ' + (i + 1);
    img.onerror = function() {
      img.onerror = null;
      img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"/></svg>';
    };
    card.appendChild(img);
    assembleOverlay.appendChild(card);

    setTimeout(function() {
      card.style.transition = 'transform 800ms cubic-bezier(0.22,1,0.36,1), opacity 800ms cubic-bezier(0.22,1,0.36,1)';
      card.style.transform = 'scale(1)';
      card.style.opacity = '1';
    }, i * ASSEMBLE_CONFIG.staggerDelay);

    setTimeout(function() {
      var centerX = window.innerWidth / 2;
      var centerY = window.innerHeight / 2;
      var targetX = centerX - cardW / 2 + (i - count / 2 + 0.5) * 4;
      var targetY = centerY - cardH / 2;
      var angle = (i < count / 2) ? -Math.PI / 8 : (i > count / 2) ? Math.PI / 8 : 0;
      card.style.transition = 'transform 400ms cubic-bezier(.25,.46,.25,.99), left 400ms cubic-bezier(.25,.46,.25,.99), top 400ms cubic-bezier(.25,.46,.25,.99)';
      card.style.left = targetX + 'px';
      card.style.top = targetY + 'px';
      card.style.transform = 'scale(1) rotateY(' + angle + 'rad)';
    }, i * ASSEMBLE_CONFIG.staggerDelay + ASSEMBLE_CONFIG.scaleDuration);
  });

  var glow = document.getElementById('spine-glow');
  if (glow) {
    setTimeout(function() {
      glow.style.transition = 'opacity 300ms ease-in-out';
      glow.style.opacity = '0.3';
      setTimeout(function() { if (glow) glow.style.opacity = '0'; }, 300);
    }, 150 + (count - 1) * ASSEMBLE_CONFIG.staggerDelay / 2);
  }

  var totalTime = Math.max(1500, 800 + (count - 1) * 60) + 500;
  setTimeout(function() { finishAssemble(); }, totalTime);
}

function finishAssemble() {
  if (assembleOverlay) {
    assembleOverlay.style.opacity = '0';
    assembleOverlay.style.transition = 'opacity 400ms ease-out';
    setTimeout(function() {
      if (assembleOverlay && assembleOverlay.parentNode) {
        assembleOverlay.parentNode.removeChild(assembleOverlay);
      }
    }, 400);
  }
  enterBookMode();
  isAnimating = false;
}

function enterBookMode() {
  var app = document.getElementById('stage');
  if (app) app.style.display = 'flex';

  var readerView = document.getElementById('view-reader');
  var gridView = document.getElementById('view-grid');
  var bookView = document.getElementById('view-book');
  if (readerView) readerView.classList.remove('view-active');
  if (gridView) gridView.classList.remove('view-active');
  if (bookView) bookView.classList.add('view-active');

  sendPagesToPlayer();
}

function sendPagesToPlayer() {
  var iframe = document.getElementById('book-iframe');
  if (!iframe || !iframe.contentWindow) {
    setTimeout(sendPagesToPlayer, 100);
    return;
  }
  var config = State.toRendererConfig();
  var pages = config.pages.slice();
  while (pages.length % 2 === 1) {
    pages.push(blankPage().dataUrl);
  }
  config.pages = pages;
  config.pageCount = pages.length;
  var grainImg = document.getElementById('grain-data');
  if (grainImg) config.grain = grainImg.src;
  iframe.contentWindow.postMessage({ type: 'THREED_BUILD', config: config }, '*');
}

function exitBookMode() {
  if (isAnimating) return;
  var readerView = document.getElementById('view-reader');
  var bookView = document.getElementById('view-book');
  if (bookView) bookView.classList.remove('view-active');
  if (readerView) readerView.classList.add('view-active');
  var iframe = document.getElementById('book-iframe');
  if (iframe) iframe.hidden = true;
  renderReader();
  updatePageBadge();
}

function setupPlayButton() {
  var playBtn = document.getElementById('btn-play');
  if (playBtn) {
    playBtn.addEventListener('click', function() {
      var bookView = document.getElementById('view-book');
      if (bookView && bookView.classList.contains('view-active')) {
        exitBookMode();
      } else {
        startAssembleAnimation();
      }
    });
  }
}

function openSheet(id) {
  var sheet = document.getElementById(id);
  if (!sheet) return;
  sheet.hidden = false;
  requestAnimationFrame(function() { sheet.classList.add('sheet-open'); });
}

function closeSheet(id) {
  var sheet = document.getElementById(id);
  if (!sheet) return;
  sheet.classList.remove('sheet-open');
  setTimeout(function() { sheet.hidden = true; }, 350);
}

function setupSheets() {
  var importBtn = document.getElementById('btn-import');
  if (importBtn) importBtn.addEventListener('click', function() { openSheet('sheet-import'); });
  document.addEventListener('click', function(e) {
    var sheets = document.querySelectorAll('.sheet');
    sheets.forEach(function(sheet) {
      if (sheet.classList.contains('sheet-open') && !sheet.contains(e.target) && e.target.id !== 'btn-import') {
        closeSheet(sheet.id);
      }
    });
  });
}

function setupKeyboardShortcuts() {
  document.addEventListener('keydown', function(e) {
    if (e.target.matches && e.target.matches('input,textarea,select,[contenteditable]')) return;
    if (e.key === 'p' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      var bookView = document.getElementById('view-book');
      if (bookView && bookView.classList.contains('view-active')) { exitBookMode(); }
      else { startAssembleAnimation(); }
    }
    if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (e.shiftKey) { State.redo(); } else { State.undo(); }
      renderReader();
      renderPanel();
      renderPageCanvas();
    }
  });
}

function setupEscapeKey() {
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      var importSheet = document.getElementById('sheet-import');
      var editorSheet = document.getElementById('sheet-editor');
      if (importSheet && !importSheet.hidden && importSheet.classList.contains('sheet-open')) { closeSheet('sheet-import'); return; }
      if (editorSheet && !editorSheet.hidden && editorSheet.classList.contains('sheet-open')) { closeEditor(); return; }
      var bookView = document.getElementById('view-book');
      if (bookView && bookView.classList.contains('view-active')) { exitBookMode(); return; }
      if (canvasMode) exitCanvasMode();
    }
  });
}

function initAssemble() {
  setupPlayButton();
  setupSheets();
  setupKeyboardShortcuts();
  setupEscapeKey();
}

window.initAssemble = initAssemble;
window.startAssembleAnimation = startAssembleAnimation;
window.enterBookMode = enterBookMode;
window.exitBookMode = exitBookMode;
window.sendPagesToPlayer = sendPagesToPlayer;
window.openSheet = openSheet;
window.closeSheet = closeSheet;
