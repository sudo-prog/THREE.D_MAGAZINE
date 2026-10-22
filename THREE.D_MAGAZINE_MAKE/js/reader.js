// THREE.D MAGAZINE MAKE — reader.js
// Single-page / side-by-side spread, zoom, double-tap reset, page badge, swipe

var readerCurrentIndex = 0;
var readerMode = 'single';
var readerZoom = 1;
var touchStartX = 0;
var touchStartY = 0;
var lastTap = 0;

function renderReader() {
  var container = document.getElementById('reader-container');
  if (!container) return;
  container.innerHTML = '';

  if (readerMode === 'single') {
    renderSinglePage(container, readerCurrentIndex);
  } else {
    renderSpread(container, readerCurrentIndex);
  }
}

function getPageImageUrl(page) {
  // Apply rotation via CSS, crop via CSS, filters via CSS
  // For simplicity, we pass the raw dataUrl and use CSS transforms
  return page.dataUrl;
}

function getFilterString(page) {
  if (!page.filters) return 'none';
  var f = page.filters;
  var parts = [];
  if (f.brightness) parts.push('brightness(' + (100 + f.brightness) + '%)');
  if (f.contrast) parts.push('contrast(' + (100 + f.contrast) + '%)');
  if (f.saturation) parts.push('saturate(' + (100 + f.saturation) + '%)');
  if (f.warmth) parts.push('sepia(' + Math.abs(f.warmth) * 0.008 + ')');
  return parts.length ? parts.join(' ') : 'none';
}

function getRotation(page) {
  return page.rotation * 90;
}

function renderSinglePage(container, index) {
  var page = State.pages[index];
  if (!page) {
    container.innerHTML = '<div class="reader-placeholder">No page selected</div>';
    return;
  }
  var rotation = getRotation(page);
  var filterStr = getFilterString(page);
  var markupOverlay = page.markup || '';

  var wrapper = document.createElement('div');
  wrapper.className = 'reader-page-wrapper';
  wrapper.style.transform = 'scale(' + readerZoom + ')';
  wrapper.style.transformOrigin = 'center center';

  var img = document.createElement('img');
  img.src = page.dataUrl;
  img.alt = 'Page ' + (index + 1);
  img.style.transform = 'rotate(' + rotation + 'deg)';
  img.style.filter = filterStr;
  img.onerror = function() {
    img.onerror = null;
    img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%238e8e93" font-family="-apple-system" font-size="14">Image load error</text></svg>';
  };

  wrapper.appendChild(img);

  // Markup overlay
  if (markupOverlay) {
    var markupImg = document.createElement('img');
    markupImg.src = markupOverlay;
    markupImg.className = 'markup-overlay';
    markupImg.style.position = 'absolute';
    markupImg.style.top = '0';
    markupImg.style.left = '0';
    markupImg.style.width = '100%';
    markupImg.style.height = '100%';
    markupImg.style.pointerEvents = 'none';
    wrapper.appendChild(markupImg);
  }

  // Page badge — REMOVED. The page counter already lives in the bottom bar
  // (#page-badge), so stamping "N / M" onto the page itself was a duplicate
  // that read as a defect. The bottom bar remains the single source of truth.

  // Markup overlay container
  wrapper.style.position = 'relative';

  container.appendChild(wrapper);
}

function renderSpread(container, index) {
  var leftIndex = Math.floor(index / 2) * 2;
  var rightIndex = leftIndex + 1;
  container.innerHTML = '';

  var spread = document.createElement('div');
  spread.className = 'reader-spread';

  for (var i = 0; i < 2; i++) {
    var pageIndex = i === 0 ? leftIndex : rightIndex;
    var pageDiv = document.createElement('div');
    pageDiv.className = 'reader-page';
    pageDiv.style.transform = 'scale(' + (readerZoom / 2) + ')';

    var page = State.pages[pageIndex];
    if (page) {
      var rotation = getRotation(page);
      var filterStr = getFilterString(page);
      var img = document.createElement('img');
      img.src = page.dataUrl;
      img.alt = 'Page ' + (pageIndex + 1);
      img.style.transform = 'rotate(' + rotation + 'deg)';
      img.style.filter = filterStr;
      img.onerror = function() {
        var self = this;
        self.onerror = null;
        self.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%238e8e93" font-family="-apple-system" font-size="14">Image load error</text></svg>';
      };
      pageDiv.appendChild(img);

      var badge = document.createElement('div');
      badge.className = 'page-badge';
      badge.textContent = (pageIndex + 1) + ' / ' + State.pageCount;
      pageDiv.appendChild(badge);
    } else {
      var placeholder = document.createElement('div');
      placeholder.className = 'reader-placeholder';
      placeholder.textContent = '';
      pageDiv.appendChild(placeholder);
      var badge2 = document.createElement('div');
      badge2.className = 'page-badge';
      badge2.textContent = (pageIndex + 1) + ' / ' + State.pageCount;
      pageDiv.appendChild(badge2);
    }
    spread.appendChild(pageDiv);
  }
  container.appendChild(spread);
}

function setupReaderZoom() {
  var container = document.getElementById('reader-container');
  if (!container) return;

  // Pinch zoom via wheel + ctrl
  container.addEventListener('wheel', function(e) {
    if (e.ctrlKey) {
      e.preventDefault();
      readerZoom = Math.max(0.5, Math.min(4, readerZoom + e.deltaY * -0.01));
      renderReader();
    }
  }, { passive: false });

  // Double-tap to reset zoom
  container.addEventListener('touchend', function(e) {
    var now = Date.now();
    if (now - lastTap < 300) {
      readerZoom = 1;
      renderReader();
      e.preventDefault();
    }
    lastTap = now;
  }, { passive: false });
}

function setupReaderSwipe() {
  var container = document.getElementById('reader-container');
  if (!container) return;
  container.addEventListener('touchstart', function(e) {
    if (e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
  }, { passive: true });
  container.addEventListener('touchend', function(e) {
    var dx = (e.changedTouches[0].clientX - touchStartX);
    var dy = (e.changedTouches[0].clientY - touchStartY);
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) {
      if (dx > 0) prevPage();
      else nextPage();
    }
  });
}

function nextPage() {
  if (readerCurrentIndex < State.pageCount - 1) {
    readerCurrentIndex++;
    State.currentIndex = readerCurrentIndex;
    renderReader();
    updatePageBadge();
  }
}

function prevPage() {
  if (readerCurrentIndex > 0) {
    readerCurrentIndex--;
    State.currentIndex = readerCurrentIndex;
    renderReader();
    updatePageBadge();
  }
}

function goToPage(index) {
  readerCurrentIndex = Math.max(0, Math.min(State.pageCount - 1, index));
  State.currentIndex = readerCurrentIndex;
  renderReader();
  updatePageBadge();
}

function toggleReaderLayout() {
  readerMode = readerMode === 'single' ? 'spread' : 'single';
  updateLayoutButton();
  renderReader();
}

function setReaderLayout(mode) {
  readerMode = mode;
  updateLayoutButton();
  renderReader();
}

function updateLayoutButton() {
  var btn = document.getElementById('btn-layout');
  if (!btn) return;
  btn.setAttribute('aria-pressed', readerMode === 'spread');
  // The icon is an SVG sprite reference, not text — swap the <use> href.
  // (Setting textContent here would re-insert a raw SF Symbols glyph name,
  // which is exactly the bug the sprite replaced.)
  var use = btn.querySelector('.sf use');
  if (use) use.setAttribute('href', readerMode === 'spread' ? '#i-rectangle-grid-2x2' : '#i-rectangle-grid-1x2');
}

function updatePageBadge() {
  var badge = document.getElementById('page-badge');
  if (!badge) return;
  var page = State.pages[readerCurrentIndex];
  if (page) {
    badge.textContent = (readerCurrentIndex + 1) + ' / ' + State.pageCount;
  } else {
    badge.textContent = '— / —';
  }
}

function initReader() {
  renderReader();
  setupReaderZoom();
  setupReaderSwipe();
  updatePageBadge();

  document.addEventListener('keydown', function(e) {
    if (e.target.matches && e.target.matches('input,textarea,select,[contenteditable]')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); prevPage(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); nextPage(); }
  });

  var prevBtn = document.getElementById('btn-prev');
  var nextBtn = document.getElementById('btn-next');
  if (prevBtn) prevBtn.addEventListener('click', prevPage);
  if (nextBtn) nextBtn.addEventListener('click', nextPage);

  var layoutBtn = document.getElementById('btn-layout');
  if (layoutBtn) layoutBtn.addEventListener('click', toggleReaderLayout);

  State.on('change', function() {
    if (readerCurrentIndex >= State.pageCount) readerCurrentIndex = Math.max(0, State.pageCount - 1);
    renderReader();
    updatePageBadge();
  });
}

window.renderReader = renderReader;
window.goToPage = goToPage;
window.nextPage = nextPage;
window.prevPage = prevPage;
window.toggleReaderLayout = toggleReaderLayout;
window.setReaderLayout = setReaderLayout;
window.initReader = initReader;
window.getReaderCurrentIndex = function() { return readerCurrentIndex; };
window.setZoom = function(zoom) {
  readerZoom = Math.max(0.5, Math.min(4, zoom));
  renderReader();
};

window.getReaderCurrentIndex = function() { return readerCurrentIndex; };
window.setZoom = function(zoom) {
  readerZoom = Math.max(0.5, Math.min(4, zoom));
  renderReader();
};
window.getReaderMode = function() { return readerMode; };
