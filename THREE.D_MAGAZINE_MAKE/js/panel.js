// THREE.D MAGAZINE MAKE — panel.js
// Collapsible side panel with drag reorder

var _isPanelOpen = false;
var panelDragStartX = 0;
var panelStartWidth = 0;
var panelDragging = false;
var panelTouchStart = null;  // {index, startY, timer}
var panelTouchDragSrc = -1;

function renderPanel() {
  var list = document.getElementById('panel-list');
  if (!list) return;
  list.innerHTML = '';

  State.pages.forEach(function(page, i) {
    var row = document.createElement('div');
    row.className = 'panel-row';
    row.dataset.index = i;
    row.draggable = true;

    var thumb = document.createElement('div');
    thumb.className = 'thumb';
    var img = document.createElement('img');
    img.src = page.dataUrl;
    img.alt = 'Page ' + (i + 1);
    img.onerror = function() {
      img.onerror = null;
      thumb.innerHTML = '<span style="color:var(--secondary-label);font-size:8px;">err</span>';
    };
    thumb.appendChild(img);
    row.appendChild(thumb);

    var label = document.createElement('div');
    label.className = 'label';
    label.textContent = page.name;
    label.title = page.name;
    row.appendChild(label);

    var dragHandle = document.createElement('div');
    dragHandle.className = 'drag-handle';
    dragHandle.innerHTML = '<span class="sf"><svg class="ic"><use href="#i-ellipsis-vertical"/></svg></span>';
    dragHandle.title = 'Drag to reorder';
    row.appendChild(dragHandle);

    var menuBtn = document.createElement('button');
    menuBtn.className = 'menu-btn';
    menuBtn.innerHTML = '<span class="sf"><svg class="ic"><use href="#i-ellipsis-vertical"/></svg></span>';
    menuBtn.setAttribute('aria-label', 'More');
    menuBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      openRowMenu(i, menuBtn);
    });
    row.appendChild(menuBtn);

    // Row drag
    row.addEventListener('dragstart', function(e) {
      panelDragSrc = i;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(i));
    });
    row.addEventListener('dragend', function() {
      if (panelDragSrc !== -1 && panelDragSrc !== parseInt(row.dataset.index)) {
        // Will be handled on drop
      }
    });
    row.addEventListener('dragover', function(e) {
      e.preventDefault();
    });
    row.addEventListener('drop', function(e) {
      e.preventDefault();
      var targetIndex = parseInt(row.dataset.index);
      if (panelDragSrc !== targetIndex && panelDragSrc >= 0) {
        State.movePage(panelDragSrc, targetIndex);
      }
      panelDragSrc = -1;
    });

    // Touch reorder: long-press (>=500ms) then vertical-drag
    row.addEventListener('touchstart', function(e) {
      if (e.touches.length !== 1) return;
      if (panelTouchStart) clearTimeout(panelTouchStart.timer);
      panelTouchStart = {
        index: i,
        startY: e.touches[0].clientY,
        timer: setTimeout(function() {
          panelTouchDragSrc = i;
          row.classList.add('dragging');
        }, 500)
      };
    });
    row.addEventListener('touchmove', function(e) {
      if (!panelTouchStart || panelTouchDragSrc === -1) return;
      e.preventDefault();
      var delta = e.touches[0].clientY - panelTouchStart.startY;
      if (Math.abs(delta) > 30) {
        var targetIndex = panelTouchDragSrc + (delta > 0 ? 1 : -1);
        targetIndex = Math.max(0, Math.min(State.pageCount - 1, targetIndex));
        if (targetIndex !== panelTouchDragSrc) {
          State.movePage(panelTouchDragSrc, targetIndex);
          panelTouchDragSrc = targetIndex;
        }
      }
    });
    row.addEventListener('touchend', function() {
      if (panelTouchStart) clearTimeout(panelTouchStart.timer);
      panelTouchStart = null;
      panelTouchDragSrc = -1;
      var draggingRows = document.querySelectorAll('.panel-row.dragging');
      for (var d = 0; d < draggingRows.length; d++) {
        draggingRows[d].classList.remove('dragging');
      }
    });
    row.addEventListener('touchcancel', function() {
      if (panelTouchStart) clearTimeout(panelTouchStart.timer);
      panelTouchStart = null;
      panelTouchDragSrc = -1;
      var draggingRows = document.querySelectorAll('.panel-row.dragging');
      for (var d = 0; d < draggingRows.length; d++) {
        draggingRows[d].classList.remove('dragging');
      }
    });

    list.appendChild(row);
  });
}

var panelDragSrc = -1;

function openRowMenu(index, anchor) {
  closeContextMenu();
  var rect = anchor.getBoundingClientRect();
  var menu = document.getElementById('ctx-menu');
  if (!menu) return;
  menu.hidden = false;
  menu.style.display = 'block';
  menu.style.left = (rect.right - 8) + 'px';
  menu.style.top = (rect.bottom - 8) + 'px';
  menu.classList.add('ctx-open');
  ctxMenuIndex = index;
}

function toggleSidePanel() {
  if (_isPanelOpen) hideSidePanel();
  else showSidePanel();
}

function showSidePanel() {
  _isPanelOpen = true;
  var panel = document.getElementById('side-panel');
  if (panel) {
    panel.hidden = false;
    // Force reflow so the browser registers the element at its initial
    // transform (translateX(100%)) before we add panel-open — this
    // ensures the CSS transition actually runs on real browsers, while
    // keeping the class synchronous for tests that check immediately.
    void panel.offsetWidth;
    panel.classList.add('panel-open');
  }
  renderPanel();
}

function hideSidePanel() {
  _isPanelOpen = false;
  var panel = document.getElementById('side-panel');
  if (panel) {
    panel.classList.remove('panel-open');
    setTimeout(function() { panel.hidden = true; }, 350);
  }
}

function setupPanelDrag() {
  var handle = document.getElementById('panel-drag');
  var panel = document.getElementById('side-panel');
  if (!handle || !panel) return;

  handle.addEventListener('mousedown', function(e) {
    panelDragStartX = e.clientX;
    panelStartWidth = panel.offsetWidth;
    panelDragging = true;
    e.preventDefault();
  });

  document.addEventListener('mousemove', function(e) {
    if (!panelDragging) return;
    var delta = panelDragStartX - e.clientX;
    var newWidth = Math.max(180, Math.min(600, panelStartWidth + delta));
    panel.style.width = newWidth + 'px';
  });

  document.addEventListener('mouseup', function() {
    panelDragging = false;
  });
}

function setupPanelFooter() {
  var addBtn = document.getElementById('btn-add-page');
  var insertBtn = document.getElementById('btn-insert-page');
  var exportBtn = document.getElementById('btn-export');

  if (addBtn) {
    addBtn.addEventListener('click', function() {
      State.addPage(blankPage());
    });
  }
  if (insertBtn) {
    insertBtn.addEventListener('click', function() {
      var idx = State.currentIndex + 1;
      State.insertPageAt(idx, blankPage());
    });
  }
  if (exportBtn) {
    exportBtn.addEventListener('click', function() {
      exportBookHtml();
    });
  }
}

function exportBookHtml() {
  // Compile a standalone, fully-offline magazine file from the page set.
  var config = State.toRendererConfig();

  var grain = '';
  var grainImg = document.getElementById('grain-data');
  if (grainImg) grain = grainImg.src;

  if (!config.pages.length) {
    alert('Add at least one page before exporting.');
    return;
  }

  // Prefer the service worker compiler — it builds off the main thread.
  // Fall back to in-page compile.js when no SW is registered (e.g. file://).
  var payload = {
    pages: config.pages,
    title: config.title || 'THREE.D MAGAZINE',
    lang: config.lang || 'en',
    portrait: config.portrait || 'single',
    grain: grain,
    filename: 'magazine'
  };

  var useWorker = ('serviceWorker' in navigator) && navigator.serviceWorker && navigator.serviceWorker.controller;

  var finish = function (html, meta) {
    var blob = new Blob([html], { type: 'text/html' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = (meta && meta.filename ? meta.filename : 'magazine') + '.html';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 0);
  };

  if (useWorker) {
    fetch('?compile=1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.blob();
    }).then(function (blob) {
      var fr = new FileReader();
      fr.onload = function () {
        var html = fr.result;
        // The worker returns the file; save it via a nested blob download.
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'magazine.html';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 0);
      };
      fr.readAsText(blob);
    }).catch(function () {
      // SW path failed: fall through to the in-page compiler.
      inPageExport(payload, finish);
    });
    return;
  }

  inPageExport(payload, finish);
}

function inPageExport(payload, finish) {
  if (!window.MagazineCompile) {
    alert('Compiler not available. Reload the app with the service worker active.');
    return;
  }
  window.MagazineCompile.compile({
    pages: payload.pages.map(function (dataUrl) { return { dataUrl: dataUrl }; }),
    title: payload.title,
    lang: payload.lang,
    portrait: payload.portrait,
    grain: payload.grain
  }).then(function (result) {
    finish(result.html, { filename: payload.filename });
  }).catch(function (err) {
    alert('Compile failed: ' + err.message);
  });
}

function setupPanelKeyboard() {
  document.addEventListener('keydown', function(e) {
    if (e.target.matches && e.target.matches('input,textarea,select,[contenteditable]')) return;
    if (e.key === 'b' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      toggleSidePanel();
    }
  });
}

function initPanel() {
  renderPanel();
  setupPanelDrag();
  setupPanelKeyboard();
  setupPanelFooter();

  State.on('change', renderPanel);
}

window.renderPanel = renderPanel;
window.toggleSidePanel = toggleSidePanel;
window.showSidePanel = showSidePanel;
window.hideSidePanel = hideSidePanel;
window.initPanel = initPanel;
window.panelOpen = function() { return _isPanelOpen; };
