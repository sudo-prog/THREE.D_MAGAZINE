// THREE.D MAGAZINE MAKE — canvas.js
// Page grid: 4 cols desktop / 2 phone, tap to jump, long-press/right-click
// for row menu, drag to reorder with blue insertion line

var canvasMode = false;
var dragSrcIndex = -1;
var dragOverIndex = -1;
var insertionLine = null;

function renderPageCanvas() {
  var grid = document.getElementById('grid-scroll');
  if (!grid) return;
  grid.innerHTML = '';

  if (State.pages.length === 0) {
    grid.innerHTML = '<div class="grid-empty">No pages yet. Tap + to import.</div>';
    return;
  }

  State.pages.forEach(function(page, i) {
    var tile = document.createElement('div');
    tile.className = 'grid-tile';
    tile.dataset.index = i;

    var img = document.createElement('img');
    img.src = page.dataUrl;
    img.alt = 'Page ' + (i + 1);
    img.onerror = function() {
      img.onerror = null;
      img.style.display = 'none';
      var placeholder = document.createElement('div');
      placeholder.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--secondary-label);font-size:12px;';
      placeholder.textContent = 'Load error';
      img.parentElement.appendChild(placeholder);
    };
    tile.appendChild(img);

    var numSpan = document.createElement('span');
    numSpan.className = 'tile-num';
    numSpan.textContent = String(i + 1);
    tile.appendChild(numSpan);

    tile.addEventListener('click', function() { selectCanvasPage(i); });
    tile.addEventListener('contextmenu', function(e) {
      e.preventDefault();
      openContextMenu(i, e.clientX, e.clientY);
    });

    // Drag support (desktop)
    tile.setAttribute('draggable', 'true');
    tile.addEventListener('dragstart', function(e) {
      dragSrcIndex = i;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(i));
      tile.classList.add('dragging');
    });
    tile.addEventListener('dragend', function() {
      tile.classList.remove('dragging');
    });
    tile.addEventListener('dragover', function(e) {
      e.preventDefault();
      var rect = tile.getBoundingClientRect();
      var after = e.clientY > rect.top + rect.height / 2;
      dragOverIndex = after ? i + 1 : i;
      dragOverIndex = Math.max(0, Math.min(State.pageCount, dragOverIndex));
      showInsertionLine(tile, after);
    });
    tile.addEventListener('dragleave', function() {
      if (dragOverIndex === i) {
        dragOverIndex = -1;
        if (insertionLine) insertionLine.style.display = 'none';
      }
    });

    // Long press (mobile)
    var pressTimer = null;
    tile.addEventListener('touchstart', function(e) {
      if (e.touches.length !== 1) return;
      pressTimer = setTimeout(function() {
        openContextMenu(i, e.touches[0].clientX, e.touches[0].clientY);
      }, 500);
    });
    tile.addEventListener('touchend', function() {
      if (pressTimer) clearTimeout(pressTimer);
    });
    tile.addEventListener('touchmove', function() {
      if (pressTimer) clearTimeout(pressTimer);
    });

    grid.appendChild(tile);
  });
}

function showInsertionLine(tile, after) {
  if (!insertionLine) {
    insertionLine = document.createElement('div');
    insertionLine.className = 'insertion-line';
    document.getElementById('grid-scroll').appendChild(insertionLine);
  }
  var rect = tile.getBoundingClientRect();
  var gridRect = tile.parentElement.getBoundingClientRect();
  insertionLine.style.display = 'block';
  if (after) {
    insertionLine.style.top = (rect.bottom - gridRect.top) + 'px';
  } else {
    insertionLine.style.top = (rect.top - gridRect.top) + 'px';
  }
}

function selectCanvasPage(index) {
  readerCurrentIndex = index;
  State.currentIndex = index;
  renderReader();
  updatePageBadge();
  exitCanvasMode();
}

function enterCanvasMode() {
  canvasMode = true;
  var readerView = document.getElementById('view-reader');
  var gridView = document.getElementById('view-grid');
  if (readerView) readerView.classList.remove('view-active');
  if (gridView) gridView.classList.add('view-active');
  var btn = document.getElementById('btn-grid');
  if (btn) btn.setAttribute('aria-pressed', 'true');
  renderPageCanvas();
}

function exitCanvasMode() {
  canvasMode = false;
  var readerView = document.getElementById('view-reader');
  var gridView = document.getElementById('view-grid');
  if (gridView) gridView.classList.remove('view-active');
  if (readerView) readerView.classList.add('view-active');
  var btn = document.getElementById('btn-grid');
  if (btn) btn.setAttribute('aria-pressed', 'false');
}

function toggleCanvasMode() {
  if (canvasMode) exitCanvasMode();
  else enterCanvasMode();
}

// --- context menu ---
var ctxMenuIndex = -1;

function openContextMenu(index, x, y) {
  ctxMenuIndex = index;
  var menu = document.getElementById('ctx-menu');
  if (!menu) return;
  menu.style.display = 'block';
  menu.style.left = (x || 0) + 'px';
  menu.style.top = (y || 0) + 'px';
  menu.classList.add('ctx-open');
}

function closeContextMenu() {
  var menu = document.getElementById('ctx-menu');
  if (menu) {
    menu.style.display = 'none';
    menu.classList.remove('ctx-open');
  }
  ctxMenuIndex = -1;
}

function setupContextMenu() {
  document.querySelectorAll('.ctx-item').forEach(function(item) {
    item.addEventListener('click', function() {
      var action = item.dataset.ctx;
      handleContextAction(action, ctxMenuIndex);
      closeContextMenu();
    });
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeContextMenu();
  });
}

function handleContextAction(action, index) {
  var page = State.pages[index];
  if (!page) return;
  switch (action) {
    case 'rotate-left': State.rotatePage(index, -1); break;
    case 'rotate-right': State.rotatePage(index, 1); break;
    case 'crop': openEditor(index, 'crop'); break;
    case 'recolour': openEditor(index, 'recolour'); break;
    case 'duplicate': State.duplicatePage(index); break;
    case 'insert-blank':
      State.insertPageAt(index + 1, blankPage());
      break;
    case 'delete':
      if (confirm('Delete page ' + (index + 1) + '?')) State.removePage(index);
      break;
  }
}

function setupCanvasKeyboard() {
  document.addEventListener('keydown', function(e) {
    if (e.target.matches && e.target.matches('input,textarea,select,[contenteditable]')) return;
    if (e.key === 'g' && (e.ctrlKey || e.metaKey) && e.shiftKey) {
      e.preventDefault();
      toggleCanvasMode();
    }
    if (e.key === 'ArrowUp' && canvasMode) {
      e.preventDefault();
      var rows = State.currentIndex - 4;
      if (rows >= 0) { readerCurrentIndex = rows; State.currentIndex = rows; }
    }
    if (e.key === 'ArrowDown' && canvasMode) {
      e.preventDefault();
      var next = State.currentIndex + 4;
      if (next < State.pageCount) { readerCurrentIndex = next; State.currentIndex = next; }
    }
  });
}

function initCanvas() {
  renderPageCanvas();
  setupContextMenu();
  setupCanvasKeyboard();

  State.on('change', function() {
    renderPageCanvas();
    renderPanel();
  });
}

window.renderPageCanvas = renderPageCanvas;
window.enterCanvasMode = enterCanvasMode;
window.exitCanvasMode = exitCanvasMode;
window.toggleCanvasMode = toggleCanvasMode;
window.openContextMenu = openContextMenu;
window.closeContextMenu = closeContextMenu;
window.initCanvas = initCanvas;
