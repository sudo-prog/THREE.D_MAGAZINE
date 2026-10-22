// THREE.D MAGAZINE MAKE — editor.js
// Editor sheet with 4 tool tabs: Rotate, Crop, Recolour, Markup

var editorIndex = -1;
var activeTab = 'rotate';
var cropRect = { x: 0, y: 0, w: 1, h: 1 };
var aspectLock = 'off';
var markupCanvas = null;
var markupCtx = null;
var markupTool = 'pen';
var markupColor = '#000000';
var markupWidth = 5;
var markupIsDrawing = false;

var FILTERS = {
  original: 'none',
  mono: 'grayscale(100%)',
  noir: 'grayscale(100%) contrast(120%)',
  sepia: 'sepia(100%) contrast(80%) brightness(90%)',
  invert: 'invert(100%)',
  fade: 'sepia(30%) contrast(80%) brightness(110%)',
};

function openEditor(index, tab) {
  editorIndex = index;
  activeTab = tab || 'rotate';
  var sheet = document.getElementById('sheet-editor');
  if (!sheet) return;
  sheet.hidden = false;
  sheet.classList.add('sheet-open');
  renderEditor();
}

function closeEditor() {
  var sheet = document.getElementById('sheet-editor');
  if (!sheet) return;
  sheet.classList.remove('sheet-open');
  setTimeout(function() { sheet.hidden = true; }, 350);
  editorIndex = -1;
}

function renderEditor() {
  var body = document.getElementById('editor-body');
  if (!body) return;
  body.innerHTML = '';

  // Body content based on tab
  if (activeTab === 'rotate') body.innerHTML = renderRotateBody();
  else if (activeTab === 'crop') body.innerHTML = renderCropBody();
  else if (activeTab === 'recolour') body.innerHTML = renderRecolourBody();
  else if (activeTab === 'markup') body.innerHTML = renderMarkupBody();

  // Tab events
  body.querySelectorAll('[data-tab]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      activeTab = btn.dataset.tab;
      renderEditor();
    });
  });

  // Cancel/Done are in the sheet footer (HTML)
  var cancelBtn = document.getElementById('btn-cancel');
  var doneBtn = document.getElementById('btn-done');
  if (cancelBtn) cancelBtn.onclick = closeEditor;
  if (doneBtn) doneBtn.onclick = commitEditor;

  // Tab-specific setup
  if (activeTab === 'rotate') setupRotate();
  else if (activeTab === 'crop') setupCrop();
  else if (activeTab === 'recolour') setupRecolour();
  else if (activeTab === 'markup') setupMarkup();
}

function renderRotateBody() {
  var page = State.pages[editorIndex];
  if (!page) return '';
  return '<div class="rotate-preview"><img src="' + escapeHtml(page.dataUrl) + '" id="rotate-preview-img"></div>' +
         '<div class="rotate-controls">' +
         '<button class="rotate-btn" data-rotate="-1"><span class="sf"><svg class="ic"><use href="#i-arrow-uturn-left"/></svg></span></button>' +
         '<button class="rotate-btn" data-rotate="1"><span class="sf"><svg class="ic"><use href="#i-arrow-uturn-right"/></svg></span></button>' +
         '</div>';
}

function setupRotate() {
  var page = State.pages[editorIndex];
  if (!page) return;
  var img = document.getElementById('rotate-preview-img');
  if (!img) return;
  img.style.transform = 'rotate(' + (page.rotation * 90) + 'deg)';
  img.style.transition = 'transform .2s';

  document.querySelectorAll('[data-rotate]').forEach(function(btn) {
    btn.onclick = function() {
      var dir = parseInt(btn.dataset.rotate);
      State.rotatePage(editorIndex, dir);
      img.style.transform = 'rotate(' + (State.pages[editorIndex].rotation * 90) + 'deg)';
    };
  });
}

function renderCropBody() {
  var page = State.pages[editorIndex];
  if (!page) return '';
  cropRect = { x: 0, y: 0, w: 1, h: 1 };
  return '<div class="crop-container">' +
         '<img src="' + escapeHtml(page.dataUrl) + '" class="crop-image" id="crop-image">' +
         '<div class="crop-overlay" id="crop-overlay"></div>' +
         '</div>' +
         '<div class="aspect-toggle">' +
         '<button class="aspect-btn active" data-aspect="off">Free</button>' +
         '<button class="aspect-btn" data-aspect="ratio">Original 1:1.377</button>' +
         '</div>';
}

function setupCrop() {
  var img = document.getElementById('crop-image');
  var overlay = document.getElementById('crop-overlay');
  if (!img || !overlay) return;

  img.onload = function() {
    drawCropOverlay();
  };

  // Aspect toggle
  document.querySelectorAll('.aspect-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.aspect-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      aspectLock = btn.dataset.aspect;
    });
  });

  // Simple click-to-crop: clicking and dragging creates a crop rect
  var isDrawing = false;
  var startX = 0, startY = 0;

  img.addEventListener('mousedown', function(e) {
    if (aspectLock === 'off') {
      isDrawing = true;
      var rect = img.getBoundingClientRect();
      startX = (e.clientX - rect.left) / rect.width;
      startY = (e.clientY - rect.top) / rect.height;
      cropRect.x = startX;
      cropRect.y = startY;
      cropRect.w = 0;
      cropRect.h = 0;
    }
  });

  img.addEventListener('mousemove', function(e) {
    if (!isDrawing) return;
    var rect = img.getBoundingClientRect();
    var endX = (e.clientX - rect.left) / rect.width;
    var endY = (e.clientY - rect.top) / rect.height;
    cropRect.x = Math.min(startX, endX);
    cropRect.y = Math.min(startY, endY);
    cropRect.w = Math.abs(endX - startX);
    cropRect.h = Math.abs(endY - startY);
    drawCropOverlay();
  });

  document.addEventListener('mouseup', function() {
    if (isDrawing) isDrawing = false;
  });
}

function drawCropOverlay() {
  var overlay = document.getElementById('crop-overlay');
  var img = document.getElementById('crop-image');
  if (!overlay || !img) return;

  overlay.style.border = '2px dashed var(--tint)';
  overlay.style.boxSizing = 'border-box';
  overlay.style.pointerEvents = 'none';
}

function renderRecolourBody() {
  var page = State.pages[editorIndex];
  if (!page) return '';
  var f = page.filters || { brightness: 0, contrast: 0, saturation: 0, warmth: 0, tint: 0, preset: 'original' };
  page.filters = f;

  var html = '<div class="recolour-preview">';
  html += '<img src="' + escapeHtml(page.dataUrl) + '" id="recolour-preview-img" style="max-width:100%;">';
  html += '</div>';
  html += '<div class="slider-group">';
  html += renderSlider('Brightness', 'brightness', f.brightness);
  html += renderSlider('Contrast', 'contrast', f.contrast);
  html += renderSlider('Saturation', 'saturation', f.saturation);
  html += renderSlider('Warmth', 'warmth', f.warmth);
  html += renderSlider('Tint', 'tint', f.tint);
  html += '</div>';
  html += '<div class="filter-strip">';
  Object.keys(FILTERS).forEach(function(name) {
    html += '<button class="filter-chip ' + (f.preset === name ? 'active' : '') + '" data-filter="' + name + '">' + name + '</button>';
  });
  html += '</div>';
  return html;
}

function renderSlider(label, key, value) {
  return '<div class="slider-row">' +
         '<label>' + label + '</label>' +
         '<input type="range" min="-100" max="100" value="' + (value || 0) + '" data-slider="' + key + '">' +
         '</div>';
}

function setupRecolour() {
  var page = State.pages[editorIndex];
  var img = document.getElementById('recolour-preview-img');
  if (!page || !img) return;

  // Slider events
  document.querySelectorAll('input[data-slider]').forEach(function(slider) {
    var key = slider.dataset.slider;
    slider.addEventListener('input', function(e) {
      var val = parseInt(e.target.value);
      page.filters[key] = val;
      applyFilterPreview(img, page);
    });
  });

  // Filter strip
  document.querySelectorAll('.filter-chip').forEach(function(chip) {
    chip.addEventListener('click', function() {
      document.querySelectorAll('.filter-chip').forEach(function(c) { c.classList.remove('active'); });
      chip.classList.add('active');
      page.filters.preset = chip.dataset.filter;
      applyFilterPreview(img, page);
    });
  });

  applyFilterPreview(img, page);
}

function applyFilterPreview(img, page) {
  var filterStr = buildFilterString(page.filters);
  var preset = page.filters.preset || 'original';
  var presetFilter = FILTERS[preset] || 'none';
  img.style.filter = presetFilter !== 'none' ? (filterStr + ' ' + presetFilter) : filterStr;
}

function buildFilterString(filters) {
  if (!filters) return 'none';
  var parts = [];
  if (filters.brightness) parts.push('brightness(' + (100 + filters.brightness) + '%)');
  if (filters.contrast) parts.push('contrast(' + (100 + filters.contrast) + '%)');
  if (filters.saturation) parts.push('saturate(' + (100 + filters.saturation) + '%)');
  if (filters.warmth) parts.push('sepia(' + Math.abs(filters.warmth) * 0.008 + ')');
  return parts.length ? parts.join(' ') : 'none';
}

function renderMarkupBody() {
  var page = State.pages[editorIndex];
  if (!page) return '';

  // Load the page image first to size the canvas
  var html = '<div class="markup-canvas-container" id="markup-container">';
  html += '<canvas class="markup-canvas" id="markup-canvas"></canvas>';
  html += '<img src="' + escapeHtml(page.dataUrl) + '" class="markup-bg" id="markup-bg" style="display:none;">';
  html += '</div>';
  html += '<div class="color-swatches">';
  html += '<div class="color-swatch swatch-red" data-color="#ff3b30"></div>';
  html += '<div class="color-swatch swatch-orange" data-color="#ff9500"></div>';
  html += '<div class="color-swatch swatch-yellow" data-color="#ffcc00"></div>';
  html += '<div class="color-swatch swatch-green" data-color="#34c759"></div>';
  html += '<div class="color-swatch swatch-blue active" data-color="#000000"></div>';
  html += '<div class="color-swatch swatch-purple" data-color="#af52de"></div>';
  html += '<div class="color-swatch swatch-black" data-color="#000000"></div>';
  html += '<div class="color-swatch swatch-white" data-color="#fff"></div>';
  html += '</div>';
  html += '<div class="width-control">';
  html += '<label>Width: <span id="width-value">5</span>px</label>';
  html += '<input type="range" min="1" max="20" value="5" class="width-slider" id="width-slider">';
  html += '</div>';
  html += '<div class="markup-toolbar">';
  html += '<button class="tool-btn active" data-tool="pen" aria-pressed="true"><span class="sf"><svg class="ic"><use href="#i-pencil-tip"/></svg></span></button>';
  html += '<button class="tool-btn" data-tool="marker"><span class="sf"><svg class="ic"><use href="#i-highlighter"/></svg></span></button>';
  html += '<button class="tool-btn" data-tool="pencil"><span class="sf"><svg class="ic"><use href="#i-pencil"/></svg></span></button>';
  html += '<button class="tool-btn" data-tool="eraser"><span class="sf"><svg class="ic"><use href="#i-eraser"/></svg></span></button>';
  html += '<button class="tool-btn" data-tool="ruler"><span class="sf"><svg class="ic"><use href="#i-ruler"/></svg></span></button>';
  html += '</div>';
  return html;
}

function setupMarkup() {
  var bg = document.getElementById('markup-bg');
  var canvas = document.getElementById('markup-canvas');
  if (!bg || !canvas) return;

  bg.onload = function() {
    canvas.width = bg.naturalWidth || 400;
    canvas.height = bg.naturalHeight || 600;
    canvas.style.maxWidth = '100%';
    canvas.style.display = 'block';

    markupCtx = canvas.getContext('2d');
    markupCtx.lineCap = 'round';
    markupCtx.lineJoin = 'round';

    // Load existing markup
    var page = State.pages[editorIndex];
    if (page && page.markup) {
      var img = new Image();
      img.onload = function() {
        markupCtx.drawImage(img, 0, 0);
      };
      img.src = page.markup;
    }

    canvas.addEventListener('mousedown', startMarkupDraw);
    canvas.addEventListener('mousemove', doMarkupDraw);
    document.addEventListener('mouseup', stopMarkupDraw);

    // Touch
    canvas.addEventListener('touchstart', function(e) {
      if (e.touches.length === 1) {
        var touch = e.touches[0];
        var mouseEvent = new MouseEvent('mousedown', {
          clientX: touch.clientX, clientY: touch.clientY
        });
        canvas.dispatchEvent(mouseEvent);
        e.preventDefault();
      }
    }, { passive: false });

    canvas.addEventListener('touchmove', function(e) {
      if (e.touches.length === 1) {
        var touch = e.touches[0];
        var mouseEvent = new MouseEvent('mousemove', {
          clientX: touch.clientX, clientY: touch.clientY
        });
        canvas.dispatchEvent(mouseEvent);
        e.preventDefault();
      }
    }, { passive: false });

    canvas.addEventListener('touchend', function() {
      var mouseEvent = new MouseEvent('mouseup', {});
      canvas.dispatchEvent(mouseEvent);
    });
  };
  bg.src = State.pages[editorIndex].dataUrl;

  // Tools
  document.querySelectorAll('.tool-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.tool-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      markupTool = btn.dataset.tool;
    });
  });

  // Colors
  document.querySelectorAll('.color-swatch').forEach(function(swatch) {
    swatch.addEventListener('click', function() {
      document.querySelectorAll('.color-swatch').forEach(function(s) { s.classList.remove('active'); });
      swatch.classList.add('active');
      markupColor = swatch.dataset.color;
    });
  });

  // Width
  var widthSlider = document.getElementById('width-slider');
  var widthValue = document.getElementById('width-value');
  if (widthSlider) {
    widthSlider.addEventListener('input', function(e) {
      markupWidth = parseInt(e.target.value);
      if (widthValue) widthValue.textContent = markupWidth;
    });
  }
}

function startMarkupDraw(e) {
  markupIsDrawing = true;
  markupCtx.fillStyle = markupColor;
  markupCtx.strokeStyle = markupColor;
  markupCtx.lineWidth = markupWidth;
  drawMarkup(e);
}

function drawMarkup(e) {
  if (!markupIsDrawing || !markupCtx) return;
  var rect = markupCanvas.getBoundingClientRect();
  var x = e.clientX - rect.left;
  var y = e.clientY - rect.top;

  if (markupTool === 'eraser') {
    markupCtx.globalCompositeOperation = 'destination-out';
    markupCtx.fillStyle = 'rgba(0,0,0,1)';
  } else {
    markupCtx.globalCompositeOperation = 'source-over';
  }

  markupCtx.fillRect(x - markupWidth / 2, y - markupWidth / 2, markupWidth, markupWidth);
}

function stopMarkupDraw() {
  markupIsDrawing = false;
  if (markupCtx) markupCtx.globalCompositeOperation = 'source-over';
}

function commitEditor() {
  var page = State.pages[editorIndex];
  if (!page) { closeEditor(); return; }

  if (activeTab === 'rotate') {
    // rotation already applied live to State
  } else if (activeTab === 'crop') {
    bakeCrop(editorIndex);
  } else if (activeTab === 'recolour') {
    bakeRecolour(editorIndex);
  } else if (activeTab === 'markup') {
    var canvas = document.getElementById('markup-canvas');
    if (canvas) {
      page.markup = canvas.toDataURL('image/png');
    }
  }
  closeEditor();
}

function bakeCrop(index) {
  var page = State.pages[index];
  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  var img = new Image();
  img.onload = function() {
    canvas.width = img.width * cropRect.w;
    canvas.height = img.height * cropRect.h;
    ctx.drawImage(img,
      cropRect.x * img.width, cropRect.y * img.height,
      cropRect.w * img.width, cropRect.h * img.height,
      0, 0, canvas.width, canvas.height
    );
    page.dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    State._emit('change');
  };
  img.src = page.dataUrl;
}

function bakeRecolour(index) {
  var page = State.pages[index];
  var filters = page.filters || {};
  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  var img = new Image();
  img.onload = function() {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.filter = buildFilterString(filters);
    ctx.drawImage(img, 0, 0);
    ctx.filter = 'none';
    page.dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    State._emit('change');
  };
  img.src = page.dataUrl;
}

function escapeHtml(text) {
  return text.replace(/[&"<']/g, function(c) {
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}

function setupEditorKeyboard() {
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      var sheet = document.getElementById('sheet-editor');
      if (sheet && !sheet.hidden && sheet.classList.contains('sheet-open')) {
        closeEditor();
      }
    }
  });
}

function initEditor() {
  setupEditorKeyboard();
  State.on('change', function() {
    if (editorIndex >= 0) {
      // re-render if index still valid
      if (editorIndex >= State.pageCount) { closeEditor(); }
    }
  });
}

window.openEditor = openEditor;
window.closeEditor = closeEditor;
window.commitEditor = commitEditor;
window.initEditor = initEditor;
window.activeTab = function() { return activeTab; };
