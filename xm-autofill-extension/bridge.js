// Bridge content script - runs on all pages
// Listens for xmData from the tracker page and stores in chrome.storage

window.addEventListener('message', function(event) {
  if (event.data && event.data.type === 'XM_AUTOFILL_DATA') {
    chrome.storage.local.set({ xmData: event.data.payload }, function() {
      window.postMessage({ type: 'XM_AUTOFILL_ACK', success: true }, '*');
    });
  }
});

// Also check localStorage fallback (if bridge wasn't loaded when Send was clicked)
try {
  var stored = localStorage.getItem('xmExtensionData');
  if (stored) {
    var data = JSON.parse(stored);
    if (data && Object.keys(data).length > 0) {
      chrome.storage.local.set({ xmData: data });
      localStorage.removeItem('xmExtensionData');
    }
  }
} catch(e) {}
