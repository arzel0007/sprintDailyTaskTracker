document.addEventListener('DOMContentLoaded', function() {
  const status = document.getElementById('status');
  const fillBtn = document.getElementById('fillBtn');
  const clearBtn = document.getElementById('clearBtn');
  const preview = document.getElementById('preview');

  // Load and display stored XM data
  function loadData() {
    chrome.storage.local.get(['xmData'], function(result) {
      if (result.xmData && Object.keys(result.xmData).length > 0) {
        const data = result.xmData;
        const rowCount = Object.keys(data).length;
        status.textContent = '\u2705 ' + rowCount + ' charge code(s) ready to fill';
        status.className = 'status ready';
        fillBtn.disabled = false;

        let html = '';
        Object.entries(data).forEach(function(entry) {
          const key = entry[0];
          const hours = entry[1];
          const total = hours.reduce(function(a, b) { return a + b; }, 0);
          html += '<div class="row"><span class="row-code">' + key + '</span><span class="row-hours">' + total.toFixed(2) + 'h</span></div>';
        });
        preview.innerHTML = html;
      } else {
        status.textContent = '\u26A0\uFE0F No data. Click "Send to XM Extension" in your tracker first.';
        status.className = 'status empty';
        fillBtn.disabled = true;
        preview.innerHTML = '';
      }
    });
  }

  loadData();

  // Auto-Fill button
  fillBtn.addEventListener('click', function() {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      var tab = tabs[0];
      if (!tab.url || (!tab.url.includes('inforcloudsuite.com') && !tab.url.includes('infor'))) {
        status.textContent = '\u274C Open XM timesheet first, then click Auto-Fill';
        status.className = 'status empty';
        return;
      }

      chrome.storage.local.get(['xmData'], function(result) {
        // Inject and execute directly in all frames
        chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          files: ['content.js']
        }, function() {
          setTimeout(function() {
            chrome.tabs.sendMessage(tab.id, {
              action: 'fillTimesheet',
              data: result.xmData
            }, function(response) {
              if (chrome.runtime.lastError) {
                status.textContent = '\u26A0\uFE0F ' + chrome.runtime.lastError.message;
                status.className = 'status empty';
              } else if (response && response.success) {
                status.textContent = '\u2705 Filled ' + response.filled + ' of ' + response.total + ' rows!';
                status.className = 'status ready';
              } else if (response) {
                status.textContent = '\u26A0\uFE0F ' + response.message;
                status.className = 'status empty';
              } else {
                status.textContent = '\u26A0\uFE0F No frame with timesheet found. Refresh XM and retry.';
                status.className = 'status empty';
              }
            });
          }, 500);
        });
      });
    });
  });

  // Clear XM fields button
  var clearFieldsBtn = document.getElementById('clearFieldsBtn');
  clearFieldsBtn.addEventListener('click', function() {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id, allFrames: true },
        files: ['content.js']
      }, function() {
        setTimeout(function() {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'clearFields' }, function(resp) {
            if (resp && resp.success) {
              status.textContent = '\u2705 Cleared ' + resp.cleared + ' fields. Click Save in XM.';
              status.className = 'status ready';
            } else {
              status.textContent = '\u26A0\uFE0F ' + (resp ? resp.message : 'Could not clear fields.');
              status.className = 'status empty';
            }
          });
        }, 500);
      });
    });
  });

  // Clear stored data button
  clearBtn.addEventListener('click', function() {
    chrome.storage.local.remove(['xmData'], function() {
      status.textContent = '\uD83D\uDDD1\uFE0F Data cleared';
      status.className = 'status';
      fillBtn.disabled = true;
      preview.innerHTML = '';
    });
  });

  // Diagnose button
  var diagBtn = document.getElementById('diagBtn');
  diagBtn.addEventListener('click', function() {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id, allFrames: true },
        files: ['content.js']
      }, function() {
        setTimeout(function() {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'diagnose' }, function(resp) {
            if (resp) {
              preview.innerHTML = '<pre style="font-size:10px;white-space:pre-wrap;">' + JSON.stringify(resp, null, 2) + '</pre>';
            } else {
              preview.innerHTML = '<pre>No frame with timesheet inputs responded.</pre>';
            }
          });
        }, 500);
      });
    });
  });
});
