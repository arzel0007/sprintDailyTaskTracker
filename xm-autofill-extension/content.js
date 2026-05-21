// Content script - injected into ALL frames on inforcloudsuite.com
// Input ID pattern: mainForm:tsCalendarDataTable_{ROW}:day{DAY}HrsFld
// Days: day2=Mon, day3=Tue, day4=Wed, day5=Thu, day6=Fri

chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'fillTimesheet') {
    // Only respond if this frame has the timesheet inputs
    var testInput = document.querySelector('input[id*="tsCalendarDataTable"]');
    if (!testInput) return false; // Let other frames handle it
    sendResponse(fillFields(request.data));
    return true;
  }
  if (request.action === 'clearFields') {
    var testInput = document.querySelector('input[id*="tsCalendarDataTable"]');
    if (!testInput) return false;
    sendResponse(clearAllFields());
    return true;
  }
  if (request.action === 'diagnose') {
    // Only respond from frame that has inputs OR report what we see
    var inputs = document.querySelectorAll('input[id*="tsCalendarDataTable"]');
    if (inputs.length === 0) return false; // Let other frames respond
    var samples = [];
    inputs.forEach(function(inp, i) { if (i < 5) samples.push(inp.id); });
    // Get row texts for debugging
    var rowTexts = [];
    for (var i = 0; i < 10; i++) {
      var inp = document.getElementById('mainForm:tsCalendarDataTable_' + i + ':day2HrsFld');
      if (!inp) break;
      var escapedPfx = 'mainForm\\:tsCalendarDataTable_' + i + '\\:col';
      var spans = document.querySelectorAll('span[id^="' + escapedPfx + '"]');
      var texts = [];
      spans.forEach(function(s) { var t = s.textContent.trim(); if (t) texts.push(t); });
      
      // Also show all element IDs for this row
      var allIds = [];
      document.querySelectorAll('[id*="tsCalendarDataTable_' + i + '"]').forEach(function(el) {
        if (el.id.indexOf('day') === -1) allIds.push(el.id);
      });
      
      rowTexts.push('Row' + i + ' spans: [' + texts.join(', ') + '] ids: [' + allIds.slice(0, 5).join(', ') + ']');
    }
    sendResponse({
      url: window.location.href,
      timesheetInputs: inputs.length,
      sampleIds: samples,
      totalInputs: document.querySelectorAll('input').length,
      rowTexts: rowTexts
    });
    return true;
  }
  return false;
});

function fillFields(xmData) {
  if (!xmData || Object.keys(xmData).length === 0) {
    return { success: false, message: 'No data to fill' };
  }

  // Find rows by scanning all span elements with tsCalendarDataTable IDs
  var rowMap = [];
  for (var i = 0; i < 50; i++) {
    var input = document.getElementById('mainForm:tsCalendarDataTable_' + i + ':day2HrsFld');
    if (!input) break;
    
    // Colons in IDs must be escaped in CSS selectors
    var escapedPrefix = 'mainForm\\:tsCalendarDataTable_' + i + '\\:col';
    var spans = document.querySelectorAll('span[id^="' + escapedPrefix + '"]');
    var cellTexts = [];
    spans.forEach(function(s) { 
      var t = s.textContent.trim();
      if (t) cellTexts.push(t);
    });
    
    rowMap.push({ index: i, cells: cellTexts, text: cellTexts.join(' | ') });
  }

  if (rowMap.length === 0) {
    return { success: false, message: 'No timesheet rows found in this frame.' };
  }

  var filled = 0;
  var total = Object.keys(xmData).length;
  var errors = [];

  Object.entries(xmData).forEach(function(entry) {
    var key = entry[0];
    var hours = entry[1];
    var parts = key.split(' | ');
    var chargeCode = parts[0].trim();
    var subtask = parts[1] ? parts[1].trim() : '';

    // Find matching row
    var matchedIndex = -1;
    for (var r = 0; r < rowMap.length; r++) {
      var hasCode = rowMap[r].cells.some(function(c) { return c === chargeCode; });
      if (!hasCode) continue;
      if (subtask && subtask !== 'No Sub-Tasks') {
        var hasSub = rowMap[r].cells.some(function(c) { return c === subtask; });
        if (hasSub) { matchedIndex = rowMap[r].index; break; }
      } else {
        matchedIndex = rowMap[r].index; break;
      }
    }
    
    // Fallback: partial match
    if (matchedIndex === -1) {
      for (var r = 0; r < rowMap.length; r++) {
        var hasCode = rowMap[r].text.includes(chargeCode);
        if (!hasCode) continue;
        if (subtask && subtask !== 'No Sub-Tasks') {
          if (rowMap[r].text.includes(subtask)) { matchedIndex = rowMap[r].index; break; }
        } else {
          matchedIndex = rowMap[r].index; break;
        }
      }
    }

    if (matchedIndex === -1) { errors.push(chargeCode + ' | ' + subtask); return; }

    // Fill Mon(day2) through Fri(day6)
    var rowFilled = false;
    for (var d = 0; d < 5; d++) {
      if (hours[d] > 0) {
        var dayNum = d + 2;
        var inp = document.getElementById('mainForm:tsCalendarDataTable_' + matchedIndex + ':day' + dayNum + 'HrsFld');
        if (inp) {
          // Just set the value - don't trigger onchange yet
          inp.value = hours[d].toFixed(2);
          rowFilled = true;
        }
      }
    }
    if (rowFilled) filled++;
  });

  // After all values are set, trigger onchange sequentially to update totals
  var filledInputs = [];
  for (var i = 0; i < 50; i++) {
    for (var d = 2; d <= 6; d++) {
      var inp = document.getElementById('mainForm:tsCalendarDataTable_' + i + ':day' + d + 'HrsFld');
      if (inp && inp.value && parseFloat(inp.value) > 0) {
        filledInputs.push(inp);
      }
    }
  }
  
  // Fire onchange one at a time with 200ms delay between each
  filledInputs.forEach(function(inp, idx) {
    setTimeout(function() {
      if (inp.onchange) { try { inp.onchange({ target: inp }); } catch(e) {} }
    }, idx * 200);
  });

  var message = errors.length > 0 ? 'Not matched: ' + errors.join(', ') : '';
  return { success: filled > 0, filled: filled, total: total, message: message };
}

function clearAllFields() {
  var cleared = 0;
  for (var i = 0; i < 50; i++) {
    var found = false;
    for (var d = 1; d <= 7; d++) {
      var inp = document.getElementById('mainForm:tsCalendarDataTable_' + i + ':day' + d + 'HrsFld');
      if (inp) {
        found = true;
        if (inp.value && inp.value !== '') {
          inp.value = '';
          cleared++;
        }
      }
    }
    if (!found) break;
  }
  return { success: true, cleared: cleared };
}
