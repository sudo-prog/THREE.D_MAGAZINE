// THREE.D MAGAZINE MAKE — import.js
// File -> pages: image decode + pdf.js rendering
// Uses vendored pdf.js from vendor/pdfjs/
// Safe in this context: dataUrl is trusted (user-selected file), onerror is on img tags

function importImage(file) {
  return new Promise(function(resolve, reject) {
    var reader = new FileReader();
    reader.onload = function() {
      var dataUrl = reader.result;
      var img = new Image();
      img.onload = function() {
        resolve(makePage(dataUrl, file.name, img.width, img.height));
      };
      img.onerror = function() { reject(new Error('Failed to decode image: ' + file.name)); };
      img.src = dataUrl;
    };
    reader.onerror = function() { reject(reader.error); };
    reader.readAsDataURL(file);
  });
}

// pdf.js 4.x ships ES modules (.mjs) only, so it must be imported, not
// loaded with a <script> tag. The worker is wired to the local dist so
// nothing is fetched at runtime.
function loadPdfJs() {
  return new Promise(function (resolve, reject) {
    if (typeof pdfjsLib !== 'undefined') { resolve(); return; }
    import('vendor/pdfjs/pdf.min.mjs')
      .then(function (mod) {
        window.pdfjsLib = mod;
        if (mod.GlobalWorkerOptions) {
          mod.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.mjs';
        }
        resolve();
      })
      .catch(function (err) {
        reject(new Error('pdf.js failed to load: ' + (err && err.message ? err.message : err)));
      });
  });
}

function importPdf(file, onProgress) {
  return new Promise(function(resolve, reject) {
    loadPdfJs().then(function() {
      var reader = new FileReader();
      reader.onload = function() {
        var data = new Uint8Array(reader.result);
        var loadingTask = pdfjsLib.getDocument({ data: data });
        if (onProgress) loadingTask.onProgress = onProgress;
        loadingTask.promise.then(function(pdf) {
          var pages = [];
          var numPages = pdf.numPages;
          var remaining = numPages;
          for (var i = 1; i <= numPages; i++) {
            (function(pageNum) {
              pdf.getPage(pageNum).then(function(page) {
                var viewport = page.getViewport({ scale: 1.5 });
                var canvas = document.createElement('canvas');
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                var ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                page.render({
                  canvasContext: ctx,
                  viewport: viewport,
                }).promise.then(function() {
                  var dataUrl = canvas.toDataURL('image/jpeg', 0.85);
                  pages[pageNum - 1] = makePage(dataUrl, file.name + ' p' + pageNum);
                  remaining--;
                  if (remaining === 0) {
                    var validPages = pages.filter(function(p) { return p !== undefined; });
                    resolve(validPages);
                  }
                }).catch(function(err) { reject(err); });
              }).catch(function(err) { reject(err); });
            })(i);
          }
        }).catch(function(err) { reject(err); });
      };
      reader.onerror = function() { reject(reader.error); };
      reader.readAsArrayBuffer(file);
    }).catch(function(err) { reject(err); });
  });
}

function pasteFromClipboard() {
  return new Promise(function(resolve, reject) {
    navigator.clipboard.read().then(function(items) {
      var pages = [];
      var promises = [];
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        for (var j = 0; j < item.types.length; j++) {
          var type = item.types[j];
          if (type.startsWith('image/')) {
            promises.push(item.getType(type).then(function(blob) {
              return blobToDataUrl(blob);
            }).then(function(dataUrl) {
              pages.push(makePage(dataUrl, 'Pasted image'));
            }));
          }
        }
      }
      Promise.all(promises).then(function() {
        resolve(pages);
      }).catch(reject);
    }).catch(reject);
  });
}

function blobToDataUrl(blob) {
  return new Promise(function(resolve) {
    var reader = new FileReader();
    reader.onload = function() { resolve(reader.result); };
    reader.readAsDataURL(blob);
  });
}

function processFiles(files, onProgress) {
  var pages = [];
  var promises = [];
  for (var i = 0; i < files.length; i++) {
    var file = files[i];
    var ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'pdf') {
      var p = importPdf(file, onProgress).then(function(pdfPages) {
        return pdfPages;
      });
      promises.push(p);
    } else if (['png','jpg','jpeg','webp','avif'].indexOf(ext) !== -1) {
      var p = importImage(file);
      promises.push(p);
    }
  }
  return Promise.all(promises).then(function(results) {
    for (var i = 0; i < results.length; i++) {
      if (Array.isArray(results[i])) {
        pages = pages.concat(results[i]);
      } else {
        pages.push(results[i]);
      }
    }
    return pages;
  });
}

function setupImportInputs() {
  var inputPhoto = document.getElementById('input-photo');
  var inputFiles = document.getElementById('input-files');

  function handleFiles(e) {
    var files = Array.prototype.slice.call(e.target.files);
    e.target.value = '';
    if (!files.length) return;
    closeSheet('sheet-import');
    processFiles(files).then(function(newPages) {
      if (!newPages.length) return;
      var idx = State.addPage(newPages[0]);
      for (var i = 1; i < newPages.length; i++) State.addPage(newPages[i]);
      State.currentIndex = idx;
      State._emit('change');
    }).catch(function(err) {
      console.error(err);
      alert('Import failed: ' + err.message);
    });
  }

  inputPhoto.addEventListener('change', handleFiles);
  inputFiles.addEventListener('change', handleFiles);

  // Photo Library
  document.querySelector('[data-action="photo"]').addEventListener('click', function() {
    inputPhoto.accept = 'image/*';
    inputPhoto.click();
  });

  // Files
  document.querySelector('[data-action="files"]').addEventListener('click', function() {
    inputFiles.click();
  });

  // Scan — use camera
  document.querySelector('[data-action="scan"]').addEventListener('click', function() {
    inputPhoto.accept = 'image/*;capture=environment';
    inputPhoto.click();
  });

  // Paste from clipboard
  document.querySelector('[data-action="paste"]').addEventListener('click', function() {
    closeSheet('sheet-import');
    pasteFromClipboard().then(function(pages) {
      if (!pages.length) { alert('No images found in clipboard.'); return; }
      var idx = State.addPage(pages[0]);
      for (var i = 1; i < pages.length; i++) State.addPage(pages[i]);
      State.currentIndex = idx;
      State._emit('change');
    }).catch(function(err) {
      alert('Paste failed: ' + err.message);
    });
  });

  // Clear all
  document.querySelector('[data-action="clear"]').addEventListener('click', function() {
    if (confirm('Clear all pages? This cannot be undone.')) {
      closeSheet('sheet-import');
      State.pushUndo(State._snapshot());
      State.pages = [];
      State.currentIndex = 0;
      State._emit('change');
    }
  });
}

window.setupImportInputs = setupImportInputs;
window.processFiles = processFiles;
window.importImage = importImage;
window.importPdf = importPdf;
