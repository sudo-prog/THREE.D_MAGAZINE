// THREE.D MAGAZINE MAKE — player.js
// Bridge: postMessage to the OpenZine renderer iframe

var playerReady = false;

function setupPlayerBridge() {
  window.addEventListener('message', function(event) {
    if (location.protocol !== 'file:') {
      var allowed = [window.location.origin, 'null'];
      if (allowed.indexOf(event.origin) === -1) return;
    }
    var data = event.data;
    if (!data || !data.type) return;
    if (data.type === 'THREED_READY' && data.config) {
      // Echo back the build request in case iframe loaded before message was sent
      // This is handled by assemble.js
    }
  });
}

function postToPlayer(type) {
  var iframe = document.getElementById('book-iframe');
  if (iframe && iframe.contentWindow) {
    iframe.contentWindow.postMessage({ type: type }, '*');
  }
}

function initPlayer() {
  setupPlayerBridge();

  var prevBtn = document.getElementById('btn-prev');
  var nextBtn = document.getElementById('btn-next');
  if (prevBtn) {
    prevBtn.addEventListener('click', function() {
      var bookView = document.getElementById('view-book');
      if (bookView && bookView.classList.contains('view-active')) {
        postToPlayer('THREED_PREV');
      } else {
        prevPage();
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', function() {
      var bookView = document.getElementById('view-book');
      if (bookView && bookView.classList.contains('view-active')) {
        postToPlayer('THREED_NEXT');
      } else {
        nextPage();
      }
    });
  }
}

window.initPlayer = initPlayer;
window.postToPlayer = postToPlayer;
