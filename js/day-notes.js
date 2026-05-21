// Day Notes System
let currentNoteDay = null;
let dayNotes = {};

// Initialize day notes system
function initDayNotes() {
    console.log('📝 Initializing day notes system...');
    
    // Add context menu listeners to all day headers
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    days.forEach(day => {
        const header = document.getElementById(`${day}Header`);
        if (header) {
            console.log(`✅ Adding context menu to ${day}Header`);
            header.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                e.stopPropagation();
                showDayContextMenu(e, day);
            });
        } else {
            console.error(`❌ Header not found: ${day}Header`);
        }
    });

    // Close context menu on click outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.day-context-menu')) {
            hideDayContextMenu();
        }
    });

    // Close modal on backdrop click
    const modal = document.getElementById('dayNoteModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target.id === 'dayNoteModal') {
                closeDayNoteModal();
            }
        });
    }

    // Load notes from storage
    loadDayNotes();
    
    console.log('✅ Day notes system initialized');
}

// Show context menu
function showDayContextMenu(event, day) {
    event.preventDefault();
    event.stopPropagation();
    
    currentNoteDay = day;
    const menu = document.getElementById('dayContextMenu');
    const addItem = document.querySelector('.day-context-menu-item[onclick*="add"]');
    const editItem = document.getElementById('editNoteMenuItem');
    const deleteItem = document.getElementById('deleteNoteMenuItem');
    
    if (!menu) return;
    
    // Show/hide items based on whether note exists
    const hasNote = dayNotes[day] && dayNotes[day].trim() !== '';
    addItem.style.display = hasNote ? 'none' : 'flex';
    editItem.style.display = hasNote ? 'flex' : 'none';
    deleteItem.style.display = hasNote ? 'flex' : 'none';
    
    // Position menu (use clientX/Y for viewport-relative positioning)
    menu.style.left = event.clientX + 'px';
    menu.style.top = event.clientY + 'px';
    menu.style.display = 'block';
    menu.style.opacity = '1';
    menu.style.transform = 'scale(1)';
    menu.style.zIndex = '10000';
    
    // Show with animation
    menu.classList.add('show');
}

// Hide context menu
function hideDayContextMenu() {
    const menu = document.getElementById('dayContextMenu');
    if (menu) {
        menu.classList.remove('show');
        menu.style.opacity = '0';
        menu.style.transform = 'scale(0.95)';
        setTimeout(() => {
            menu.style.display = 'none';
        }, 150);
    }
}

// Open note modal
function openDayNoteModal(mode) {
    hideDayContextMenu();
    
    const modal = document.getElementById('dayNoteModal');
    const title = document.getElementById('dayNoteModalTitle');
    const textarea = document.getElementById('dayNoteTextarea');
    
    if (!modal || !title || !textarea) {
        console.error('❌ Modal elements not found');
        return;
    }
    
    if (!currentNoteDay) {
        console.error('❌ No day selected');
        return;
    }
    
    // Set title and content
    const dayName = currentNoteDay.charAt(0).toUpperCase() + currentNoteDay.slice(1);
    title.textContent = mode === 'edit' ? `Edit Note - ${dayName}` : `Add Note - ${dayName}`;
    textarea.value = dayNotes[currentNoteDay] || '';
    
    // Show modal
    modal.classList.add('show');
    setTimeout(() => textarea.focus(), 100);
}

// Close note modal
function closeDayNoteModal() {
    const modal = document.getElementById('dayNoteModal');
    modal.classList.remove('show');
    document.getElementById('dayNoteTextarea').value = '';
    hideDayContextMenu();
}

// Save note
function saveDayNote() {
    const textarea = document.getElementById('dayNoteTextarea');
    const note = textarea.value.trim();
    
    if (note) {
        dayNotes[currentNoteDay] = note;
        updateNoteIndicator(currentNoteDay);
        saveDayNotesToStorage();
        showToast('Note saved successfully', 'success');
    } else {
        // If empty, delete the note
        delete dayNotes[currentNoteDay];
        removeNoteIndicator(currentNoteDay);
        saveDayNotesToStorage();
        showToast('Note removed', 'info');
    }
    
    closeDayNoteModal();
    hideDayContextMenu();
}

// Delete note with confirmation modal
function deleteDayNote() {
    hideDayContextMenu();
    
    // Show confirmation modal
    const confirmModal = document.createElement('div');
    confirmModal.className = 'day-note-modal show';
    confirmModal.id = 'deleteConfirmModal';
    confirmModal.innerHTML = `
        <div class="day-note-modal-content" style="max-width: 400px;">
            <div class="day-note-modal-header">
                <h3 class="day-note-modal-title">Delete Note</h3>
            </div>
            <p style="margin: 20px 0; color: #172b4d;">Are you sure you want to delete this note?</p>
            <div class="day-note-modal-actions">
                <button class="day-note-btn day-note-btn-secondary" onclick="document.getElementById('deleteConfirmModal').remove()">Cancel</button>
                <button class="day-note-btn day-note-btn-danger" onclick="confirmDeleteNote()">Delete</button>
            </div>
        </div>
    `;
    document.body.appendChild(confirmModal);
}

// Confirm delete
function confirmDeleteNote() {
    delete dayNotes[currentNoteDay];
    removeNoteIndicator(currentNoteDay);
    saveDayNotesToStorage();
    showToast('Note deleted', 'success');
    
    // Remove only the confirmation modal
    const confirmModal = document.getElementById('deleteConfirmModal');
    if (confirmModal) confirmModal.remove();
}

// Show toast notification
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `day-note-toast day-note-toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Update note indicator
function updateNoteIndicator(day) {
    const header = document.getElementById(`${day}Header`);
    if (!header) return;
    
    // Remove existing indicator
    const existing = header.querySelector('.day-note-indicator');
    if (existing) existing.remove();
    
    // Add new indicator with note icon
    const indicator = document.createElement('div');
    indicator.className = 'day-note-indicator';
    indicator.innerHTML = `
        📝
        <div class="day-note-tooltip">${dayNotes[day]}</div>
    `;
    header.appendChild(indicator);
}

// Remove note indicator
function removeNoteIndicator(day) {
    const header = document.getElementById(`${day}Header`);
    if (!header) return;
    
    const indicator = header.querySelector('.day-note-indicator');
    if (indicator) indicator.remove();
}

// Save notes to storage
function saveDayNotesToStorage() {
    const sprint = document.getElementById('sprintDropdown')?.value;
    const week = document.getElementById('weekStart')?.value;
    
    if (!sprint || !week) return;
    
    const key = `DATA_${sprint}_${week}`;
    
    // Get existing data
    const existingData = JSON.parse(localStorage.getItem(key) || '{}');
    
    // Update with notes
    existingData.dayNotes = dayNotes;
    
    // Save back
    localStorage.setItem(key, JSON.stringify(existingData));
    
    console.log('📝 Day notes saved:', dayNotes);
}

// Load notes from storage
function loadDayNotes() {
    const sprint = document.getElementById('sprintDropdown')?.value;
    const week = document.getElementById('weekStart')?.value;
    
    if (!sprint || !week) return;
    
    const key = `DATA_${sprint}_${week}`;
    let data = JSON.parse(localStorage.getItem(key) || '{}');
    
    // Fallback: migrate from old key format (without DATA_ prefix)
    if (!data.dayNotes) {
        const oldKey = `${sprint}_${week}`;
        const oldData = JSON.parse(localStorage.getItem(oldKey) || '{}');
        if (oldData.dayNotes) {
            data.dayNotes = oldData.dayNotes;
            // Migrate: save to new key and clean old
            const merged = JSON.parse(localStorage.getItem(key) || '{}');
            merged.dayNotes = oldData.dayNotes;
            localStorage.setItem(key, JSON.stringify(merged));
            delete oldData.dayNotes;
            if (Object.keys(oldData).length === 0) {
                localStorage.removeItem(oldKey);
            } else {
                localStorage.setItem(oldKey, JSON.stringify(oldData));
            }
            console.log('📝 Migrated day notes from old key:', oldKey, '→', key);
        }
    }
    
    dayNotes = data.dayNotes || {};
    
    // Update all indicators
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    days.forEach(day => {
        if (dayNotes[day]) {
            updateNoteIndicator(day);
        } else {
            removeNoteIndicator(day);
        }
    });
    
    console.log('📥 Day notes loaded:', dayNotes);
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(initDayNotes, 500);
    });
} else {
    setTimeout(initDayNotes, 500);
}

// Also reinitialize when switching weeks
window.addEventListener('load', () => {
    setTimeout(initDayNotes, 1000);
});
