// Real-time clock function
// RTO cycle prevention flag
let isUpdatingRTO = false;

// Add loading state helper
function showLoading(element) {
    if (element) {
        element.style.opacity = '0.6';
        element.style.pointerEvents = 'none';
    }
}

function hideLoading(element) {
    if (element) {
        element.style.opacity = '1';
        element.style.pointerEvents = 'auto';
    }
}

// Folding squares loading overlay
let _loadingOverlay = null;
let _overlayShownAt = 0;
const _MIN_DISPLAY = 300;
function _getOverlay() {
    if (!_loadingOverlay) {
        const div = document.createElement('div');
        div.className = 'loading-overlay';
        div.innerHTML = '<div class="loader-container"><div class="loader-half"></div><div class="loader-half"></div></div><div class="loading-text">Loading...</div>';
        document.body.appendChild(div);
        _loadingOverlay = div;
    }
    return _loadingOverlay;
}
function showLoadingOverlay(msg) {
    const o = _getOverlay();
    if (msg) o.querySelector('.loading-text').textContent = msg;
    _overlayShownAt = Date.now();
    o.classList.add('visible');
}
function hideLoadingOverlay() {
    const elapsed = Date.now() - _overlayShownAt;
    const remaining = Math.max(0, _MIN_DISPLAY - elapsed);
    setTimeout(() => _getOverlay().classList.remove('visible'), remaining);
}

// Smooth scroll to element
function smoothScrollTo(element) {
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// Week selector functions
// loadSprintWeeks - defined in index.html (reads from dropdown dataset)

function selectWeek(weekStart) {
    console.log('📅 selectWeek called with:', weekStart);
    document.getElementById('weekStart').value = weekStart;
    
    // Parse the weekStart date and ensure it's a Monday
    const weekStartDate = new Date(weekStart);
    console.log('📅 Week start date:', weekStartDate.toDateString());
    
    switchToWeek(weekStartDate);
    highlightCurrentWeek();
    updateCurrentWeekBadge();
}

function highlightCurrentWeek() {
    const currentWeekStart = document.getElementById('weekStart').value;
    document.querySelectorAll('.week-item-compact').forEach(item => {
        const weekDate = item.querySelector('.week-date-range').textContent;
        item.classList.toggle('active', weekDate === currentWeekStart);
    });
    
    // Update context display after highlighting
    if (typeof updateCurrentContext === 'function') {
        updateCurrentContext();
    }
}

function showNewWeekModal() {
    // Reuse existing sprint management modal
    showSprintManagement();
}

function toggleWeeksList() {
    const weeksList = document.getElementById('weeksList');
    const toggleBtn = document.getElementById('toggleWeeksBtn');
    const toggleIcon = document.getElementById('toggleIcon');
    
    if (weeksList.classList.contains('collapsed')) {
        weeksList.classList.remove('collapsed');
        weeksList.classList.add('expanded');
        toggleBtn.querySelector('span:first-child').textContent = 'Hide Weeks';
        toggleIcon.classList.add('expanded');
    } else {
        weeksList.classList.remove('expanded');
        weeksList.classList.add('collapsed');
        toggleBtn.querySelector('span:first-child').textContent = 'Show Weeks';
        toggleIcon.classList.remove('expanded');
    }
}

function toggleWeekSummary() {
    const cards = document.getElementById('weekSummaryCards');
    const chevron = document.getElementById('summaryChevron');
    const isCollapsed = cards.classList.contains('collapsed');

    if (isCollapsed) {
        cards.classList.remove('collapsed');
        chevron.classList.add('expanded');
        localStorage.setItem('weekSummaryExpanded', 'true');
    } else {
        cards.classList.add('collapsed');
        chevron.classList.remove('expanded');
        localStorage.setItem('weekSummaryExpanded', 'false');
    }
}

function syncSummaryBar() {
    const barTotal = document.getElementById('barWeekTotal');
    const barNeeded = document.getElementById('barHoursNeeded');
    const barScore = document.getElementById('barScore');
    const barBreaks = document.getElementById('barBreaks');

    if (barTotal) {
        const total = parseFloat(document.getElementById('weekTotal')?.textContent) || 0;
        barTotal.textContent = total.toFixed(2);
        barTotal.style.color = total > 40 ? 'var(--th-accent-danger, #ff5630)' : '';
    }
    if (barNeeded) {
        const val = document.getElementById('hoursNeeded')?.textContent || '40.00';
        const status = document.getElementById('hoursStatus')?.textContent || '';
        const isOvertime = status.includes('exceeded') || status.includes('Overtime');
        barNeeded.textContent = val;
        barNeeded.style.color = isOvertime ? 'var(--th-accent-danger, #ff5630)' : '';
        const label = document.getElementById('barHoursLabel');
        if (label) label.textContent = isOvertime ? 'overtime' : 'remaining';
    }
    if (barScore) barScore.textContent = document.getElementById('productivityScore')?.textContent || '0';
    if (barBreaks) barBreaks.textContent = document.getElementById('todayBreakHours')?.textContent || '0';
}

// Restore summary state and sync bar on load
document.addEventListener('DOMContentLoaded', function() {
    const expanded = localStorage.getItem('weekSummaryExpanded') === 'true';
    const cards = document.getElementById('weekSummaryCards');
    const chevron = document.getElementById('summaryChevron');
    if (expanded && cards) {
        cards.classList.remove('collapsed');
        if (chevron) chevron.classList.add('expanded');
    }
    // Sync bar values periodically
    setInterval(syncSummaryBar, 2000);
    setTimeout(syncSummaryBar, 500);
});

function initializeSprintDropdown() {
    const sprintDropdown = document.getElementById('sprintDropdown');
    const currentSprint = JSON.parse(localStorage.getItem('currentSprint') || '{}');
    
    if (currentSprint.name) {
        sprintDropdown.innerHTML = `
            <option value="">Select Sprint...</option>
            <option value="${currentSprint.name}" selected>${currentSprint.name}</option>
        `;
        loadSprintWeeks();
    }
}

function updateCurrentWeekBadge() {
    const currentWeekBadge = document.getElementById('currentWeekBadge');
    if (!currentWeekBadge) return;
    
    // Get week number from the existing UI element
    const weekNumberEl = document.getElementById('weekNumber');
    const totalWeeksEl = document.getElementById('totalWeeks');
    
    if (weekNumberEl && weekNumberEl.textContent) {
        const weekNum = weekNumberEl.textContent;
        currentWeekBadge.textContent = `Week ${weekNum}`;
        currentWeekBadge.style.display = 'inline-block';
        console.log('✅ Badge shown from UI:', currentWeekBadge.textContent);
    } else {
        currentWeekBadge.style.display = 'none';
    }
}

// updateDateTime - see consolidated version below (line ~252)

function updateSidebarContext() {
    const el = document.getElementById('sidebarContext');
    if (!el) return;
    const sprint = JSON.parse(localStorage.getItem('currentSprint') || '{}');
    const weekNum = document.getElementById('weekNumber')?.textContent;
    const parts = [];
    if (sprint.name) parts.push(sprint.name);
    if (weekNum) parts.push('Week ' + weekNum);
    el.textContent = parts.join(' · ') || '';
}

// To-Do Filtering
let currentTodoFilter = 'current-week';

function filterTodos(filterType) {
    currentTodoFilter = filterType;
    
    // Update button states
    document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`filter${filterType.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('')}`).classList.add('active');
    
    // Get current week date range
    const weekStart = new Date(document.getElementById('weekStart').value);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 4); // Friday
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Filter todos
    document.querySelectorAll('#todosContainer .todo-item').forEach(item => {
        const dueDateInput = item.querySelector('.todo-date');
        const checkbox = item.querySelector('.todo-checkbox');
        const isCompleted = checkbox && checkbox.checked;
        
        // Never hide completed items
        if (isCompleted) {
            item.style.display = '';
            return;
        }
        
        const dueDate = dueDateInput && dueDateInput.value ? new Date(dueDateInput.value) : null;
        if (dueDate) dueDate.setHours(0, 0, 0, 0);
        
        let show = false;
        
        if (filterType === 'all') {
            show = true;
        } else if (filterType === 'current-week') {
            // Show if: no due date OR due date within current week OR overdue
            if (!dueDate) {
                show = true;
            } else if (dueDate >= weekStart && dueDate <= weekEnd) {
                show = true;
            } else if (dueDate < today) {
                show = true; // Show overdue items
            }
        } else if (filterType === 'overdue') {
            show = dueDate && dueDate < today;
        }
        
        item.style.display = show ? '' : 'none';
    });
}

function updateDateTime() {
    const now = new Date();
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    };
    document.getElementById('datetimeDisplay').textContent = now.toLocaleDateString('en-US', options);
}

// Start the clock
setInterval(updateDateTime, 1000);
updateDateTime(); // Initial call

// Global variables for week management
let currentWeekKey = '';
let weekHistory = {};
let sprintSettings = {};
let activityHistory = new Set();

// Initialize WFH badges for all days
function initializeWFHBadges() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    days.forEach(day => {
        const wfhBadge = document.getElementById(`${day}WFH`);
        const rtoStatus = document.getElementById(`${day}RTO`);
        
        // Show WFH badge if RTO is not visible
        if (wfhBadge && rtoStatus) {
            if (rtoStatus.style.display === 'none' || !rtoStatus.style.display) {
                wfhBadge.style.display = 'block';
            }
        }
        
        // Check for holiday activities
        updateDayBadgeAndHeader(day);
    });
}

// Check if day has holiday activity and update badge/header
function updateDayBadgeAndHeader(day) {
    const container = document.getElementById(day + 'Activities');
    const wfhBadge = document.getElementById(`${day}WFH`);
    const dayHeader = document.querySelector(`[data-day="${day}"] .day-header`);
    
    if (!container || !wfhBadge || !dayHeader) return;
    
    // Check if any activity contains "holiday" (case insensitive)
    let hasHoliday = false;
    const rows = container.querySelectorAll('.activity-row');
    rows.forEach(row => {
        const activityInput = row.querySelector('.activity-input');
        if (activityInput && activityInput.value.toLowerCase().includes('holiday')) {
            hasHoliday = true;
        }
    });
    
    if (hasHoliday) {
        wfhBadge.innerHTML = '🏖️ HOLIDAY';
        dayHeader.classList.add('holiday');
        dayHeader.classList.remove('rto-day');
    } else {
        wfhBadge.innerHTML = '🏠 WFH';
        dayHeader.classList.remove('holiday');
    }
}

// Initialize with current week
document.addEventListener('DOMContentLoaded', function() {
    showLoadingOverlay('Loading your tracker...');
    // Load all data first
    loadAllData();
    
    // Initialize WFH badges for all days
    initializeWFHBadges();
    
    // Initialize sprint dropdown
    initializeSprintDropdown();
    
    // Update week badge multiple times to ensure it shows
    setTimeout(() => updateCurrentWeekBadge(), 500);
    setTimeout(() => updateCurrentWeekBadge(), 1000);
    setTimeout(() => updateCurrentWeekBadge(), 2000);
    setTimeout(() => updateSidebarContext(), 500);
    
    // Load saved tab state
    loadSavedTab();
    
    // Set up field state management
    setupFieldStateManagement();
    
    // Set up autocomplete for activity inputs
    setupActivityAutocomplete();
    
    // Then set up event listeners
    document.querySelectorAll('.hours-input').forEach(input => {
        input.addEventListener('change', updateTotals);
    });
    
    document.getElementById('weekStart').addEventListener('change', function() {
        const newWeekStart = new Date(this.value);
        switchToWeek(newWeekStart);
    });
    
    // REMOVED AUTO-SAVE from sprint changes - was causing data loss during loading
    document.getElementById('sprintName').addEventListener('input', function() {
        console.log('Sprint name changed - NO auto-save triggered');
    });
    document.getElementById('sprintStart').addEventListener('change', function() {
        console.log('Sprint start changed - NO auto-save triggered');
    });
    document.getElementById('sprintEnd').addEventListener('change', function() {
        console.log('Sprint end changed - NO auto-save triggered');
    });
    
    // Show page loaded toast
    showToast('Data loaded successfully', 'success');
    hideLoadingOverlay();
    updateSidebarContext();
});

// Setup field state management for activity and time inputs
function setupFieldStateManagement() {
    // Add event listeners to all activity and time inputs
    document.addEventListener('input', function(e) {
        if (e.target.classList.contains('activity-input') || e.target.classList.contains('start-time') || e.target.classList.contains('end-time')) {
            updateFieldState(e.target);
        }
    });
    
    document.addEventListener('blur', function(e) {
        if (e.target.classList.contains('activity-input') || e.target.classList.contains('start-time') || e.target.classList.contains('end-time')) {
            updateFieldState(e.target);
        }
    });
    
    document.addEventListener('focus', function(e) {
        if (e.target.classList.contains('activity-input') || e.target.classList.contains('start-time') || e.target.classList.contains('end-time')) {
            updateFieldState(e.target);
        }
    });
    
    // Initialize existing fields
    document.querySelectorAll('.activity-input, .start-time, .end-time').forEach(updateFieldState);
}

// Simplified field state management - removed problematic has-value logic
function updateFieldState(field) {
    // Removed has-value class management that was causing display issues
    return;
}

// Generate reporting analytics
function generateReportingAnalytics() {
    const today = new Date();
    const currentWeekStart = new Date(document.getElementById('weekStart').value);
    
    // Calculate daily productivity (current day of week)
    const dayIndex = today.getDay() === 0 ? 6 : today.getDay() - 1; // Convert Sunday=0 to index
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const todayName = days[dayIndex] || 'monday';
    
    let dailyHours = 0;
    const todayContainer = document.getElementById(todayName + 'Activities');
    if (todayContainer) {
        todayContainer.querySelectorAll('.activity-row').forEach(row => {
            const startTime = row.querySelector('.start-time').value;
            const endTime = row.querySelector('.end-time').value;
            if (startTime && endTime) {
                dailyHours += calculateTimeDifference(startTime, endTime);
            }
        });
    }
    
    // Calculate weekly productivity
    let weeklyHours = 0;
    const activityStats = {};
    const xmStats = {};
    
    days.forEach(day => {
        const container = document.getElementById(day + 'Activities');
        container.querySelectorAll('.activity-row').forEach(row => {
            const activity = row.querySelector('.activity-input').value;
            const startTime = row.querySelector('.start-time').value;
            const endTime = row.querySelector('.end-time').value;
            
            if (startTime && endTime) {
                const hours = calculateTimeDifference(startTime, endTime);
                weeklyHours += hours;
                
                // Track activity stats
                if (activity) {
                    activityStats[activity] = (activityStats[activity] || 0) + hours;
                    
                    // Track XM code stats
                    const mapping = getXMCodeForActivity(activity);
                    const xmKey = `${mapping.xmCode} | ${mapping.subtask}`;
                    xmStats[xmKey] = (xmStats[xmKey] || 0) + hours;
                }
            }
        });
    });
    
    // Find most used activity
    let mostUsedActivity = '-';
    let mostUsedHours = 0;
    Object.entries(activityStats).forEach(([activity, hours]) => {
        if (hours > mostUsedHours) {
            mostUsedActivity = activity;
            mostUsedHours = hours;
        }
    });
    
    // Update analytics cards
    document.getElementById('dailyProductivity').textContent = dailyHours.toFixed(2) + 'h';
    document.getElementById('weeklyProductivity').textContent = weeklyHours.toFixed(2) + 'h';
    document.getElementById('mostUsedActivity').textContent = mostUsedActivity;
    document.getElementById('mostUsedActivityHours').textContent = mostUsedHours.toFixed(2) + 'h total';
    
    // Generate activity distribution
    generateDistributionChart('activityDistribution', activityStats, weeklyHours);
    
    // Generate XM code distribution
    generateDistributionChart('xmDistribution', xmStats, weeklyHours);
}

// Generate distribution chart
function generateDistributionChart(containerId, stats, totalHours) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    if (totalHours === 0) {
        container.innerHTML = '<div style="text-align: center; color: #6b778c; padding: 20px;">No data available</div>';
        return;
    }
    
    // Sort by hours descending and take top 10
    const sortedStats = Object.entries(stats)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 10);
    
    sortedStats.forEach(([label, hours]) => {
        const percentage = (hours / totalHours * 100).toFixed(1);
        
        const item = document.createElement('div');
        item.className = 'distribution-item';
        item.innerHTML = `
            <div class="distribution-label">${label}</div>
            <div class="distribution-bar">
                <div class="distribution-fill" style="width: ${percentage}%"></div>
            </div>
            <div class="distribution-percentage">${percentage}%</div>
        `;
        
        container.appendChild(item);
    });
}

// Calculate time difference in hours
function calculateTimeDifference(startTime, endTime) {
    if (!startTime || !endTime) return 0;
    
    const start = new Date(`2000-01-01 ${startTime}`);
    const end = new Date(`2000-01-01 ${endTime}`);
    
    let hours = (end - start) / (1000 * 60 * 60);
    if (hours < 0) hours += 24; // Handle overnight activities
    
    return hours;
}

// To Do's Management
function addTodo() {
    const container = document.getElementById('todosContainer');
    const todoItem = document.createElement('div');
    todoItem.className = 'todo-item';
    
    todoItem.innerHTML = `
        <input type="text" class="todo-activity" placeholder="Activity/Task">
        <input type="text" class="todo-due-date" placeholder="MM/DD/YYYY">
        <select class="todo-status">
            <option value="not-started">Not Started</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="blocked">Blocked</option>
            <option value="completed">Completed</option>
            <option value="done">Done</option>
        </select>
        <input type="text" class="todo-notes" placeholder="Notes">
        <button class="todo-remove" onclick="removeTodo(this)">×</button>
    `;
    
    // Add new todo at the top
    container.insertBefore(todoItem, container.firstChild);
    
    // Add event listeners
    const statusSelect = todoItem.querySelector('.todo-status');
    const dueDateInput = todoItem.querySelector('.todo-due-date');
    const activityInput = todoItem.querySelector('.todo-activity');
    const notesInput = todoItem.querySelector('.todo-notes');
    
    statusSelect.addEventListener('change', () => updateTodoStatus(todoItem));
    dueDateInput.addEventListener('change', () => updateTodoDueDate(todoItem));
    
    // Add Enter key save functionality
    [activityInput, notesInput].forEach(input => {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveCurrentWeekData();
                // Sort after saving
                setTimeout(() => {
                    sortTodos();
                    checkNearlyDueTodos();
                }, 10);
                showToast('To Do saved successfully', 'success');
                input.blur(); // Remove focus after save
            }
        });
    });
    
    // Set default due date to today
    const today = new Date();
    dueDateInput.value = `${(today.getMonth() + 1).toString().padStart(2, '0')}/${today.getDate().toString().padStart(2, '0')}/${today.getFullYear()}`;
    updateTodoDueDate(todoItem);
    
    // Set initial added timestamp for new todo
    const addedTime = new Date().toLocaleString();
    statusSelect.dataset.addedAt = addedTime;
    statusSelect.setAttribute('title', `Added: ${addedTime}`);
    
    // Save immediately after adding with small delay to ensure DOM is updated
    setTimeout(() => {
        saveCurrentWeekData();
        // Sort after saving
        setTimeout(() => {
            sortTodos();
            checkNearlyDueTodos();
        }, 10);
        showToast('To Do added successfully', 'success');
        
        // Focus after toast with longer delay
        setTimeout(() => {
            if (document.contains(activityInput)) {
                activityInput.focus();
            }
        }, 100);
    }, 10);
}

function removeTodo(button) {
    button.parentElement.remove();
    saveCurrentWeekData();
    checkNearlyDueTodos();
}

function updateTodoStatus(todoItem) {
    const status = todoItem.querySelector('.todo-status').value;
    const statusSelect = todoItem.querySelector('.todo-status');
    const currentTime = new Date().toLocaleString();
    
    if (status === 'completed' || status === 'done') {
        todoItem.classList.add('completed');
        // Always set fresh completion timestamp when changing to completed
        statusSelect.setAttribute('title', `Completed on: ${currentTime}`);
        statusSelect.dataset.completedAt = currentTime;
    } else if (status === 'not-started') {
        todoItem.classList.remove('completed');
        // Set added timestamp for not-started status
        if (!statusSelect.dataset.addedAt) {
            statusSelect.dataset.addedAt = currentTime;
        }
        statusSelect.setAttribute('title', `Added: ${statusSelect.dataset.addedAt}`);
        delete statusSelect.dataset.completedAt;
    } else {
        todoItem.classList.remove('completed');
        // Add last updated tooltip for other statuses
        statusSelect.setAttribute('title', `Last updated: ${currentTime}`);
        statusSelect.dataset.lastUpdated = currentTime;
        delete statusSelect.dataset.completedAt;
    }
    
    // Auto-sort todos after status change
    setTimeout(() => {
        sortTodos();
        checkNearlyDueTodos();
    }, 100);
    
    saveCurrentWeekData();
}

function updateTodoDueDate(todoItem) {
    const dateInput = todoItem.querySelector('.todo-due-date') || todoItem.querySelector('.todo-date');
    if (!dateInput) return; // Safety check
    
    const dateValue = dateInput.value;
    if (!dateValue) return; // No date set
    
    const dueDate = new Date(dateValue);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    // Remove existing due date classes
    todoItem.classList.remove('overdue', 'due-soon');
    
    // Add appropriate class based on due date
    if (dueDate < today) {
        todoItem.classList.add('overdue');
    } else if (dueDate <= tomorrow) {
        todoItem.classList.add('due-soon');
    }
    
    // Auto-sort todos after due date change
    setTimeout(() => {
        sortTodos();
        checkNearlyDueTodos();
    }, 100);
    
    saveCurrentWeekData();
}

function sortTodos() {
    const container = document.getElementById('todosContainer');
    const todos = Array.from(container.querySelectorAll('.todo-item'));
    
    todos.sort((a, b) => {
        const statusA = a.querySelector('.todo-status').value;
        const statusB = b.querySelector('.todo-status').value;
        const dueDateA = new Date(a.querySelector('.todo-due-date').value || '9999-12-31');
        const dueDateB = new Date(b.querySelector('.todo-due-date').value || '9999-12-31');
        
        // Check if completed
        const isCompletedA = statusA === 'Completed' || statusA === 'completed' || statusA === 'done';
        const isCompletedB = statusB === 'Completed' || statusB === 'completed' || statusB === 'done';
        
        // Completed items go to bottom
        if (isCompletedA && !isCompletedB) return 1;
        if (!isCompletedA && isCompletedB) return -1;
        
        // If both are completed, sort by completion time (most recent first)
        if (isCompletedA && isCompletedB) {
            const completedAtA = a.querySelector('.todo-status').dataset.completedAt;
            const completedAtB = b.querySelector('.todo-status').dataset.completedAt;
            
            if (completedAtA && completedAtB) {
                return new Date(completedAtB) - new Date(completedAtA); // Most recent first
            }
            if (completedAtA && !completedAtB) return -1;
            if (!completedAtA && completedAtB) return 1;
        }
        
        // Within same completion status, sort by due date
        return dueDateA - dueDateB;
    });
    
    // Re-append sorted todos
    todos.forEach(todo => container.appendChild(todo));
}

function loadTodos(data) {
    console.log('📋 loadTodos() called with data:', data);
    const container = document.getElementById('todosContainer');
    container.innerHTML = '';
    
    // Handle case where data or todos don't exist
    if (!data || !data.todos || data.todos.length === 0) {
        console.log('📋 No todos to load');
        return;
    }
    
    console.log('📋 Loading', data.todos.length, 'todos into UI');
    data.todos.forEach((todo, index) => {
        console.log(`📋 Loading todo ${index}:`, todo.activity, '- Status:', todo.status);
        const todoItem = document.createElement('div');
        todoItem.className = 'todo-item';
            
            todoItem.innerHTML = `
                <input type="text" class="todo-activity" placeholder="Activity/Task" value="${todo.activity || ''}">
                <input type="text" class="todo-due-date" placeholder="MM/DD/YYYY" value="${todo.dueDate || ''}">
                <select class="todo-status">
                    <option value="not-started" ${todo.status === 'not-started' ? 'selected' : ''}>Not Started</option>
                    <option value="pending" ${todo.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="in-progress" ${todo.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                    <option value="blocked" ${todo.status === 'blocked' ? 'selected' : ''}>Blocked</option>
                    <option value="completed" ${todo.status === 'completed' ? 'selected' : ''}>Completed</option>
                    <option value="done" ${todo.status === 'done' ? 'selected' : ''}>Done</option>
                </select>
                <input type="text" class="todo-notes" placeholder="Notes" value="${todo.notes || ''}">
                <button class="todo-remove" onclick="removeTodo(this)">×</button>
            `;
            
            container.appendChild(todoItem);
            
            // Add event listeners
            const statusSelect = todoItem.querySelector('.todo-status');
            const dueDateInput = todoItem.querySelector('.todo-due-date');
            const activityInput = todoItem.querySelector('.todo-activity');
            const notesInput = todoItem.querySelector('.todo-notes');
            
            // Restore timestamps and tooltips
            if (todo.completedAt && (todo.status === 'completed' || todo.status === 'done')) {
                statusSelect.setAttribute('title', `Completed on: ${todo.completedAt}`);
                statusSelect.dataset.completedAt = todo.completedAt;
            } else if (todo.status === 'not-started' && todo.addedAt) {
                statusSelect.setAttribute('title', `Added: ${todo.addedAt}`);
                statusSelect.dataset.addedAt = todo.addedAt;
            } else if (todo.lastUpdated) {
                statusSelect.setAttribute('title', `Last updated: ${todo.lastUpdated}`);
                statusSelect.dataset.lastUpdated = todo.lastUpdated;
            }
            
            statusSelect.addEventListener('change', () => updateTodoStatus(todoItem));
            dueDateInput.addEventListener('change', () => updateTodoDueDate(todoItem));
            
            // Add Enter key save functionality
            [activityInput, notesInput].forEach(input => {
                input.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        saveCurrentWeekData();
                        showToast('To Do saved successfully', 'success');
                        input.blur(); // Remove focus after save
                    }
                });
            });
            
            // Update status and due date styling
            updateTodoStatus(todoItem);
            updateTodoDueDate(todoItem);
        });
    
    // Sort todos after loading
    sortTodos();
    
    // Check for nearly due todos
    setTimeout(() => checkNearlyDueTodos(), 100);
}


// Clear current week activities from storage and resave current state
function clearAndResaveActivities() {
    console.log('=== CLEARING ACTIVITIES DEBUG ===');
    console.log('Current week key:', currentWeekKey);
    console.log('Week history before clear:', weekHistory[currentWeekKey]);
    
    if (weekHistory[currentWeekKey]) {
        weekHistory[currentWeekKey].activities = {};
        console.log('Cleared activities for current week');
    }
    
    saveCurrentWeekData();
    console.log('Week history after resave:', weekHistory[currentWeekKey]);
    console.log('=== END CLEARING ACTIVITIES DEBUG ===');
}

// RTO Management
function updateRTOCard() {
    if (isUpdatingRTO) return;
    isUpdatingRTO = true;
    
    console.log('🔄 updateRTOCard() called');
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const selectedDays = [];
    
    days.forEach((day, index) => {
        const checkbox = document.getElementById(`rto-${day}`);
        const dayHeader = document.querySelector(`[data-day="${day}"] .day-header`);
        const rtoStatus = document.getElementById(`${day}RTO`);
        const wfhBadge = document.getElementById(`${day}WFH`);
        const confirmed = checkbox ? checkbox.dataset.confirmed === 'true' : false;
        const checked = checkbox ? checkbox.checked : false;
        
        console.log(`📋 ${day}: checkbox=${checked}, confirmed=${confirmed}`);
        
        if (checkbox && checkbox.checked) {
            const date = getDateForDay(day);
            const monthName = date.toLocaleDateString('en-US', { month: 'short' });
            selectedDays.push(`${dayNames[index]}, ${monthName} ${date.getDate()}`);
            
            // Add RTO highlight to day header
            if (dayHeader) {
                dayHeader.classList.add('rto-day');
            }
            
            // Show RTO status, hide WFH badge
            if (rtoStatus) rtoStatus.style.display = 'block';
            if (wfhBadge) wfhBadge.style.display = 'none';
        } else {
            // Remove RTO highlight from day header
            if (dayHeader) {
                dayHeader.classList.remove('rto-day');
            }
            
            // Hide RTO status, show WFH badge
            if (rtoStatus) rtoStatus.style.display = 'none';
            if (wfhBadge) wfhBadge.style.display = 'block';
        }
    });
    
    const rtoCard = document.getElementById('rtoCard');
    const rtoText = document.getElementById('rtoText');
    
    if (selectedDays.length > 0) {
        rtoText.textContent = `Your RTO day(s) this week: ${selectedDays.join(', ')}`;
        rtoCard.classList.remove('hidden');
        console.log(`🏢 RTO card updated: ${selectedDays.join(', ')}`);
    } else {
        rtoCard.classList.add('hidden');
        console.log('❌ RTO card hidden - no RTO days');
    }
    
    isUpdatingRTO = false;
    
    saveCurrentWeekData();
}

function getDateForDay(day) {
    const weekStart = new Date(document.getElementById('weekStart').value);
    const dayIndex = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].indexOf(day);
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + dayIndex);
    return date;
}

// loadRTOSettings/saveRTOSettings - see consolidated versions below (line ~3079)

function saveTodos(data) {
    console.log('=== SAVING TODOS DEBUG ===');
    console.log('Data object before saving todos:', data);
    
    const todos = [];
    const todoItems = document.querySelectorAll('.todo-item');
    console.log('Found todo items in DOM:', todoItems.length);
    
    todoItems.forEach((item, index) => {
        const statusSelect = item.querySelector('.todo-status');
        const todoData = {
            activity: item.querySelector('.todo-activity').value,
            dueDate: item.querySelector('.todo-due-date').value,
            status: statusSelect.value,
            notes: item.querySelector('.todo-notes').value,
            completedAt: statusSelect.dataset.completedAt || null,
            lastUpdated: statusSelect.dataset.lastUpdated || null,
            addedAt: statusSelect.dataset.addedAt || null
        };
        console.log(`Todo ${index}:`, todoData);
        todos.push(todoData);
    });
    
    data.todos = todos;
    console.log('Final data.todos:', data.todos);
    console.log('=== END SAVING TODOS DEBUG ===');
}

function getUncompletedTodos() {
    console.log('📋 getUncompletedTodos() called');
    const uncompletedTodos = [];
    const todoItems = document.querySelectorAll('.todo-item');
    console.log('📋 Found', todoItems.length, 'total todo items');
    
    todoItems.forEach((item, index) => {
        const status = item.querySelector('.todo-status').value;
        const activity = item.querySelector('.todo-activity').value;
        console.log(`📋 Todo ${index}: "${activity}" - Status: ${status}`);
        
        if (status !== 'completed' && status !== 'done') {
            const todoData = {
                activity: activity,
                dueDate: item.querySelector('.todo-due-date').value,
                status: status,
                notes: item.querySelector('.todo-notes').value
            };
            uncompletedTodos.push(todoData);
            console.log('📋 Added uncompleted todo:', todoData.activity);
        } else {
            console.log('📋 Skipped completed todo:', activity);
        }
    });
    
    console.log('📋 Total uncompleted todos:', uncompletedTodos.length);
    return uncompletedTodos;
}

function carryOverTodos(uncompletedTodos, newWeekKey) {
    console.log('📋 carryOverTodos() called with:', uncompletedTodos.length, 'todos for week:', newWeekKey);
    console.log('📋 Uncompleted todos:', uncompletedTodos);
    
    if (uncompletedTodos.length === 0) {
        console.log('📋 No todos to carry over');
        return;
    }
    
    // Get existing todos for the new week
    const existingData = weekHistory[newWeekKey] || {};
    const existingTodos = existingData.todos || [];
    console.log('📋 Existing todos in target week:', existingTodos.length);
    
    // Save original todos before adding carried over ones
    if (!existingData.originalTodos) {
        existingData.originalTodos = [...existingTodos];
        console.log('📋 Saved', existingTodos.length, 'original todos for week:', newWeekKey);
    }
    
    // Add uncompleted todos to the new week (avoid duplicates)
    uncompletedTodos.forEach(todo => {
        const isDuplicate = existingTodos.some(existing => 
            existing.activity === todo.activity && existing.notes === todo.notes
        );
        
        if (!isDuplicate) {
            existingTodos.push(todo);
            console.log('📋 Added todo:', todo.activity);
        } else {
            console.log('📋 Skipped duplicate todo:', todo.activity);
        }
    });
    
    // Update the week history
    if (!weekHistory[newWeekKey]) {
        weekHistory[newWeekKey] = {};
    }
    weekHistory[newWeekKey].todos = existingTodos;
    weekHistory[newWeekKey].originalTodos = existingData.originalTodos;
    console.log('📋 Updated week history with', existingTodos.length, 'total todos');
    
    // Reload todos in UI
    loadTodos({ todos: existingTodos });
    
    if (uncompletedTodos.length > 0) {
        showToast(`${uncompletedTodos.length} uncompleted todo(s) carried over`, 'info');
        console.log('📋 Toast shown for', uncompletedTodos.length, 'carried over todos');
    }
}

function checkNearlyDueTodos() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    const todayStr = today.toISOString().split('T')[0];
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    const nearlyDueTodos = [];
    const todoItems = document.querySelectorAll('.todo-item');
    
    todoItems.forEach(item => {
        const status = item.querySelector('.todo-status').value;
        const dueDate = item.querySelector('.todo-due-date').value;
        
        if (status !== 'completed' && status !== 'done' && dueDate) {
            if (dueDate === todayStr || dueDate === tomorrowStr || dueDate < todayStr) {
                nearlyDueTodos.push(item);
            }
        }
    });
    
    const alertButton = document.getElementById('fabAlert');
    const alertCount = document.getElementById('alertCount');
    
    if (nearlyDueTodos.length > 0) {
        alertButton.style.display = 'flex';
        alertCount.textContent = nearlyDueTodos.length;
    } else {
        alertButton.style.display = 'none';
    }
    
    return nearlyDueTodos;
}

function scrollToNearlyDueTodos() {
    const nearlyDueTodos = checkNearlyDueTodos();
    
    if (nearlyDueTodos.length > 0) {
        // Switch to calendar tab if not already there
        showTab('calendar');
        
        // Scroll to todos section
        const todosSection = document.querySelector('.todos-section');
        if (todosSection) {
            todosSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            
            // Highlight the first nearly due todo
            nearlyDueTodos[0].style.border = '2px solid #dc3545';
            nearlyDueTodos[0].style.borderRadius = '8px';
            
            // Remove highlight after 3 seconds
            setTimeout(() => {
                nearlyDueTodos[0].style.border = '';
                nearlyDueTodos[0].style.borderRadius = '';
            }, 3000);
        }
    }
}

function arrangeActivitiesByTime(day) {
    const container = document.getElementById(day + 'Activities');
    const activities = Array.from(container.querySelectorAll('.activity-row'));
    
    // Separate empty/new activities from filled ones
    const emptyRows = activities.filter(a => !a.querySelector('.start-time').value);
    const filledRows = activities.filter(a => a.querySelector('.start-time').value);
    
    // Sort filled activities by start time (latest first)
    filledRows.sort((a, b) => {
        const timeA = a.querySelector('.start-time').value;
        const timeB = b.querySelector('.start-time').value;
        return timeB.localeCompare(timeA);
    });
    
    // Re-append: empty/new rows first (top), then sorted filled rows
    emptyRows.forEach(activity => container.appendChild(activity));
    filledRows.forEach(activity => container.appendChild(activity));
}

// Arrange all days' activities by time
function arrangeAllActivitiesByTime() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    days.forEach(day => arrangeActivitiesByTime(day));
}
const activityKeywords = [
    // CLOUD_Corp_HC_HCM_PS_Sustain - Project Administration
    'scrum', 'sprint planning', 'retro', 'retrospective', 'standup', 'daily standup', 'refinement', 'emails', 'email', 'meeting', 'meetings',
    
    // Management Activities - No Sub-Tasks
    '1:1', '360', 'rre', 'goal setting', 'admin', 'administrative',
    
    // Personal Time Off and Holidays - No Sub-Tasks
    'pto', 'leave', 'holiday',
    
    // General Internal Meetings - No Sub-Tasks
    'townhall', 'all-hands', 'company event', 'team building', 'interview', 'mentor', 'ape', 'fire drill', 'phoenix speaks',
    
    // General Training - No Sub-Tasks
    'udemy', 'neo', 'policytech', 'lms', 'compliance training', 'data privacy', 'dlsu mit',
    
    // CLOUD_Corp_HC_HCM_PS_CloudMaturity - Training
    'product training', 'onboarding', 'training',
    
    // CLOUD_Corp_HC_HCM_PS_Experience - Test Automation
    'menu v3', 'impact assessment',
    
    // CLOUD_Corp_HC_HCM_PS_CustomerEngagements - Quality Assurance
    'ppv testing', 'customer orders',
    
    // CLOUD_Corp_HC_HCM_PS_CustomerEngagements - Test Automation
    'ppv automation', 'automating ppv', 'fully automated ppv',
    
    // CLOUD_Corp_HC_HCM_PS_Sustain - Quality Assurance
    'manual testing', 'shift-left testing', 'prevalidation testing', 'bug verification', 'emergency updates', 'critical fix testing', 'monthly ppv testing',
    
    // CLOUD_Corp_HC_HCM_PS_Sustain - Test Automation
    'automation', 'maintenance', 'conversion', 'script maintenance',
    
    // CLOUD_Corp_HC_HCM_PS_Sustain - Documentation
    'test case maintenance', 'master test cases', 'zephyr migration', 'documentation',
    
    // CLOUD_Corp_HC_HCM_PS_CloudMaturity - Test Automation
    'taas automation', 'new integrations', 'cri', 'cu enhancements',
    
    // Internal Projects and Process - No Sub-Tasks
    'jira migration', 'internal projects'
];

// Setup autocomplete for activity inputs
function setupActivityAutocomplete() {
    // Disabled - using new custom dropdown system in index.html
    return;
    
    document.addEventListener('input', function(e) {
        if (e.target.classList.contains('activity-input')) {
            showAutocomplete(e.target);
        }
    });
    
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.autocomplete-container')) {
            hideAllAutocomplete();
        }
    });
}

function showAutocomplete(input) {
    return; // Disabled - using new system
    
    const value = input.value.toLowerCase();
    
    // Combine activity keywords and activity history
    const allActivities = [...activityKeywords, ...Array.from(activityHistory)];
    const uniqueActivities = [...new Set(allActivities)];
    
    let matches;
    if (value.length === 0) {
        // Show recent activity history when no input
        matches = Array.from(activityHistory).slice(-8);
    } else if (value.length < 2) {
        hideAutocomplete(input);
        return;
    } else {
        matches = uniqueActivities.filter(activity => 
            activity.toLowerCase().includes(value)
        ).slice(0, 8);
    }
    
    if (matches.length === 0) {
        hideAutocomplete(input);
        return;
    }
    
    let dropdown = input.parentNode.querySelector('.autocomplete-dropdown');
    if (!dropdown) {
        dropdown = document.createElement('div');
        dropdown.className = 'autocomplete-dropdown';
        input.parentNode.appendChild(dropdown);
    }
    
    dropdown.innerHTML = matches.map(match => 
        `<div class="autocomplete-item" onclick="selectAutocomplete('${match}', this)">${match}</div>`
    ).join('');
    
    dropdown.style.display = 'block';
}

function hideAutocomplete(input) {
    const dropdown = input.parentNode.querySelector('.autocomplete-dropdown');
    if (dropdown) {
        dropdown.style.display = 'none';
    }
}

function hideAllAutocomplete() {
    document.querySelectorAll('.autocomplete-dropdown').forEach(dropdown => {
        dropdown.style.display = 'none';
    });
}

function selectAutocomplete(value, element) {
    const container = element.closest('.autocomplete-container');
    if (!container) return; // Skip if not found (new system handles this)
    
    const input = container.querySelector('.activity-input');
    if (!input) return;
    
    input.value = value;
    updateFieldState(input);
    hideAutocomplete(input);
    
    // Trigger change event for any listeners
    input.dispatchEvent(new Event('input', { bubbles: true }));
}
const activityToXMMapping = {
    // Scrum Ceremonies - Project Administration
    'scrum': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'sprint planning': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'retro': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'retrospective': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'standup': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'daily standup': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'refinement': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    
    // Admin Activities - Project Administration (partial)
    '1:1': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    '360': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'rre': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'admin': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    
    // Management Activities - No Sub-Tasks
    'goal setting': {
        xmCode: 'Management Activities',
        subtask: 'No Sub-Tasks'
    },
    'administrative': {
        xmCode: 'Management Activities',
        subtask: 'No Sub-Tasks'
    },
    
    // Personal Time Off and Holidays - No Sub-Tasks
    'pto': {
        xmCode: 'Personal Time Off and Holidays',
        subtask: 'No Sub-Tasks'
    },
    'leave': {
        xmCode: 'Personal Time Off and Holidays',
        subtask: 'No Sub-Tasks'
    },
    'holiday': {
        xmCode: 'Personal Time Off and Holidays',
        subtask: 'No Sub-Tasks'
    },
    
    // General Internal Meetings - No Sub-Tasks
    'townhall': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    'all-hands': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    'company event': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    'team building': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    'interview': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    'internship interview': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    'mentor': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    'ape': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    'fire drill': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    'phoenix speaks': {
        xmCode: 'General Internal Meetings',
        subtask: 'No Sub-Tasks'
    },
    
    // General Training - No Sub-Tasks
    'udemy': {
        xmCode: 'General Training',
        subtask: 'No Sub-Tasks'
    },
    'neo': {
        xmCode: 'General Training',
        subtask: 'No Sub-Tasks'
    },
    'policytech': {
        xmCode: 'General Training',
        subtask: 'No Sub-Tasks'
    },
    'lms': {
        xmCode: 'General Training',
        subtask: 'No Sub-Tasks'
    },
    'compliance training': {
        xmCode: 'General Training',
        subtask: 'No Sub-Tasks'
    },
    'data privacy': {
        xmCode: 'General Training',
        subtask: 'No Sub-Tasks'
    },
    'dlsu mit': {
        xmCode: 'General Training',
        subtask: 'No Sub-Tasks'
    },
    
    // Product-specific Training - CloudMaturity
    'product training': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CloudMaturity',
        subtask: 'Training'
    },
    'onboarding': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CloudMaturity',
        subtask: 'Training'
    },
    'training': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CloudMaturity',
        subtask: 'Training'
    },
    
    // Menu v3 Test Scripts - Experience
    'menu v3': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Experience',
        subtask: 'Test Automation'
    },
    'impact assessment': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Experience',
        subtask: 'Test Automation'
    },
    
    // PPV Testing Customer Orders - CustomerEngagements QA
    'ppv testing': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CustomerEngagements',
        subtask: 'Quality Assurance'
    },
    'customer orders': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CustomerEngagements',
        subtask: 'Quality Assurance'
    },
    
    // Automating PPV Customer Orders - CustomerEngagements Automation
    'ppv automation': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CustomerEngagements',
        subtask: 'Test Automation'
    },
    'automating ppv': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CustomerEngagements',
        subtask: 'Test Automation'
    },
    'fully automated ppv': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CustomerEngagements',
        subtask: 'Test Automation'
    },
    
    // Manual Testing Activities - Sustain QA
    'manual testing': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Quality Assurance'
    },
    'shift-left testing': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Quality Assurance'
    },
    'prevalidation testing': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Quality Assurance'
    },
    'bug verification': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Quality Assurance'
    },
    'emergency updates': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Quality Assurance'
    },
    'critical fix testing': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Quality Assurance'
    },
    'monthly ppv testing': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Quality Assurance'
    },
    
    // Automation/Maintenance/Conversion - Sustain Automation
    'automation': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Test Automation'
    },
    'maintenance': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Test Automation'
    },
    'conversion': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Test Automation'
    },
    'script maintenance': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Test Automation'
    },
    'ppv test execution': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Test Automation'
    },
    'test execution': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Test Automation'
    },
    
    // Test Case Maintenance - Sustain Documentation
    'test case maintenance': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Documentation'
    },
    'master test cases': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Documentation'
    },
    'zephyr migration': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Documentation'
    },
    'documentation': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Documentation'
    },
    
    // TaaS Automation - CloudMaturity Automation
    'taas automation': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CloudMaturity',
        subtask: 'Test Automation'
    },
    'new integrations': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CloudMaturity',
        subtask: 'Test Automation'
    },
    'cri': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CloudMaturity',
        subtask: 'Test Automation'
    },
    'cu enhancements': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_CloudMaturity',
        subtask: 'Test Automation'
    },
    
    // Internal Projects - No Sub-Tasks
    'jira migration': {
        xmCode: 'Internal Projects and Process',
        subtask: 'No Sub-Tasks'
    },
    'internal projects': {
        xmCode: 'Internal Projects and Process',
        subtask: 'No Sub-Tasks'
    },
    
    // Email activities - Sustain Project Administration
    'emails': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'email': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    
    // General meetings - Sustain Project Administration
    'meeting': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    },
    'meetings': {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    }
};

// Function to check for multiple XM code matches
function checkMultipleXMMatches(activityName) {
    const activity = activityName.toLowerCase().trim();
    const matches = [];
    
    // Exclude email/emails conflicts
    if (activity === 'email' || activity === 'emails') {
        return [];
    }
    
    // Allow specific combinations that shouldn't conflict
    const allowedCombinations = [
        { longer: 'ppv test execution', shorter: 'test execution' },
        // Add more allowed combinations here if needed
    ];
    
    // Check direct match first
    if (activityToXMMapping[activity]) {
        matches.push({
            keyword: activity,
            xmCode: activityToXMMapping[activity].xmCode,
            subtask: activityToXMMapping[activity].subtask
        });
    }
    
    // Check partial matches
    for (const key in activityToXMMapping) {
        if (key !== activity && activity.includes(key)) {
            // Skip email conflicts
            if ((key === 'email' || key === 'emails') && (activity === 'email' || activity === 'emails')) {
                continue;
            }
            
            // Skip allowed combinations
            const isAllowedCombination = allowedCombinations.some(combo => 
                activity === combo.longer && key === combo.shorter
            );
            if (isAllowedCombination) {
                continue;
            }
            
            matches.push({
                keyword: key,
                xmCode: activityToXMMapping[key].xmCode,
                subtask: activityToXMMapping[key].subtask
            });
        }
    }
    
    return matches;
}

// Function to map activity name to XM code
function getXMCodeForActivity(activityName) {
    const activity = activityName.toLowerCase().trim();
    
    // Direct match
    if (activityToXMMapping[activity]) {
        return activityToXMMapping[activity];
    }
    
    // Partial match - sort keys by length (longest first) to match more specific terms first
    const sortedKeys = Object.keys(activityToXMMapping).sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
        if (activity.includes(key)) {
            return activityToXMMapping[key];
        }
    }
    
    // Default mapping for unrecognized activities
    return {
        xmCode: 'CLOUD_Corp_HC_HCM_PS_Sustain',
        subtask: 'Project Administration'
    };
}

// Function to refresh XM summary based on daily activities
function refreshXMSummary() {
    console.log('🔄 Refreshing XM Summary - Force recompute all mappings');
    const xmSummary = {};
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    
    // Process each day's activities
    days.forEach((day, dayIndex) => {
        const container = document.getElementById(day + 'Activities');
        const activities = container.querySelectorAll('.activity-row');
        
        // Process activities for this day
        
        activities.forEach(row => {
            // Skip cancelled activities
            if (row.classList.contains('cancelled')) {
                console.log('⏭️ Skipping cancelled activity');
                return;
            }
            
            const activityName = row.querySelector('.activity-input').value;
            const startTime = row.querySelector('.start-time').value;
            const endTime = row.querySelector('.end-time').value;
            
            if (activityName && startTime && endTime) {
                // Calculate hours
                const start = new Date('2000-01-01 ' + startTime);
                const end = new Date('2000-01-01 ' + endTime);
                let hours = (end - start) / (1000 * 60 * 60);
                if (hours < 0) hours += 24; // Handle overnight activities
                
                // Get XM code mapping - FORCE RECOMPUTE
                const mapping = getXMCodeForActivity(activityName);
                
                // Debug log for interview activities
                if (activityName.toLowerCase().includes('interview')) {
                    console.log('🔍 Interview mapping:', {
                        activity: activityName,
                        mapping: mapping
                    });
                }
                
                const key = `${mapping.xmCode}|${mapping.subtask}`;
                
                // Activity mapped successfully
                
                // Initialize if not exists
                if (!xmSummary[key]) {
                    xmSummary[key] = {
                        xmCode: mapping.xmCode,
                        subtask: mapping.subtask,
                        hours: [0, 0, 0, 0, 0], // Mon, Tue, Wed, Thu, Fri
                        total: 0
                    };
                }
                
                // Add hours to the appropriate day
                xmSummary[key].hours[dayIndex] += hours;
                xmSummary[key].total += hours;
            }
        });
    });
    
    // Generate XM summary table
    generateXMSummaryTable(xmSummary);
    
    // Update activity mapping display
    updateActivityMappingDisplay();
    
    // Update total row displays
    const dayTotals = [0, 0, 0, 0, 0]; // Mon, Tue, Wed, Thu, Fri
    Object.values(xmSummary).forEach(item => {
        for (let i = 0; i < 5; i++) {
            dayTotals[i] += item.hours[i];
        }
    });
    
    const totalIds = ['totalMon', 'totalTue', 'totalWed', 'totalThu', 'totalFri'];
    dayTotals.forEach((total, i) => {
        const el = document.getElementById(totalIds[i]);
        if (el) el.textContent = total.toFixed(2);
    });
    
    // Update week total
    const weekTotal = dayTotals.reduce((sum, val) => sum + val, 0);
    const weekTotalEl = document.getElementById('totalWeek');
    if (weekTotalEl) weekTotalEl.textContent = weekTotal.toFixed(2);
    
    console.log('✅ XM Summary refresh complete');
}

// Function to generate XM summary table
function generateXMSummaryTable(xmSummary) {
    const container = document.getElementById('plainXMTable');
    if (!container) {
        console.log('ERROR: plainXMTable not found');
        return;
    }
    
    // Apply styling to container
    // Let CSS handle the styling - don't override with JavaScript
    
    // Clear existing rows except header
    const rows = container.querySelectorAll('tr');
    for (let i = 1; i < rows.length; i++) {
        rows[i].remove();
    }
    
    // Sort XM codes for consistent display
    const sortedKeys = Object.keys(xmSummary).sort();
    
    sortedKeys.forEach(key => {
        const item = xmSummary[key];
        
        // Create table row
        const xmRow = document.createElement('tr');
        
        // XM Code cell with subtask as subtitle
        const xmCodeCell = document.createElement('td');
        xmCodeCell.className = 'xm-code-cell';
        xmCodeCell.innerHTML = `
            <div class="xm-code-content">
                <span class="xm-code-main">${item.xmCode}</span>
                <span class="xm-code-subtitle">${item.subtask}</span>
            </div>
        `;
        xmRow.appendChild(xmCodeCell);
        
        // Add day columns
        for (let i = 0; i < 5; i++) {
            const dayCell = document.createElement('td');
            const hours = item.hours[i].toFixed(2);
            dayCell.textContent = hours;
            dayCell.setAttribute('data-value', hours);
            xmRow.appendChild(dayCell);
        }
        
        // Total column
        const weekTotalCell = document.createElement('td');
        const total = item.hours.reduce((sum, hours) => sum + hours, 0);
        weekTotalCell.textContent = total.toFixed(2);
        weekTotalCell.setAttribute('data-value', total.toFixed(2));
        xmRow.appendChild(weekTotalCell);
        
        container.appendChild(xmRow);
    });
    
    // Force style the xm-row total-row elements to match existing design
    const totalRows = document.querySelectorAll('.xm-row.total-row');
    totalRows.forEach(row => {
        row.style.cssText = `
            background: #f8f9fa !important;
            color: #333 !important;
            border-radius: 8px !important;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1) !important;
            border: 1px solid #ddd !important;
            font-family: inherit !important;
            padding: 15px 12px !important;
            margin: 15px 0 !important;
            transition: all 0.2s ease !important;
        `;
        
        // Style total label to match existing headers
        const totalLabel = row.querySelector('.total-label');
        if (totalLabel) {
            totalLabel.style.cssText = `
                font-weight: 600 !important;
                font-size: 14px !important;
                text-align: center !important;
                color: #333 !important;
            `;
        }
        
        // Style total cells to match existing data cells
        const totalCells = row.querySelectorAll('.total-cell');
        totalCells.forEach(cell => {
            cell.style.cssText = `
                text-align: center !important;
                font-weight: 500 !important;
                color: #555 !important;
                font-family: monospace !important;
                padding: 8px 12px !important;
            `;
        });
    });
    
    // Force style the header row to match existing design
    const headerRow = container.querySelector('tr:first-child');
    if (headerRow) {
        headerRow.style.cssText = `
            background: #f8f9fa !important;
            color: #333 !important;
            border-bottom: 2px solid #ddd !important;
        `;
        
        const headerCells = headerRow.querySelectorAll('td');
        headerCells.forEach(cell => {
            cell.style.cssText = `
                font-weight: 600 !important;
                font-size: 14px !important;
                text-align: center !important;
                padding: 15px 12px !important;
                border-bottom: none !important;
                color: #333 !important;
            `;
        });
    }
    
    // Style data rows to match existing pattern
    const dataRows = container.querySelectorAll('tr:not(:first-child)');
    dataRows.forEach(row => {
        row.style.cssText = `
            transition: all 0.2s ease !important;
            border-bottom: 1px solid #eee !important;
        `;
        
        row.addEventListener('mouseenter', () => {
            row.style.backgroundColor = '#f8f9fa';
        });
        
        row.addEventListener('mouseleave', () => {
            row.style.backgroundColor = 'white';
        });
        
        const cells = row.querySelectorAll('td');
        cells.forEach((cell, index) => {
            cell.style.cssText = `
                padding: 12px !important;
                border-bottom: 1px solid #eee !important;
                vertical-align: middle !important;
                ${index === 0 ? 'text-align: left !important; font-weight: 500 !important; color: #333 !important;' : 'text-align: center !important; font-weight: 400 !important; color: #555 !important; font-family: monospace !important;'}
            `;
        });
    });
    
    // Force repaint to ensure table content displays on initial load
    container.style.display = 'none';
    container.offsetHeight; // Trigger reflow
    container.style.display = '';
}

// Function to update activity mapping display
function updateActivityMappingDisplay() {
    const container = document.getElementById('activityMappingGrid');
    container.innerHTML = `
        <thead>
            <tr>
                <th class="activity-col">Activity</th>
                <th class="arrow-col"></th>
                <th class="xm-col">XM Code</th>
                <th class="subtask-col">Subtask</th>
            </tr>
        </thead>
        <tbody>
        </tbody>
    `;
    
    const tbody = container.querySelector('tbody');
    
    // Show mappings for activities that have been used
    const usedActivities = new Set();
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    
    days.forEach(day => {
        const container = document.getElementById(day + 'Activities');
        const activities = container.querySelectorAll('.activity-row');
        
        activities.forEach(row => {
            // Skip cancelled activities
            if (row.classList.contains('cancelled')) {
                return;
            }
            
            const activityName = row.querySelector('.activity-input').value;
            if (activityName && activityName.trim()) {
                usedActivities.add(activityName.trim());
            }
        });
    });
    
    // Display mappings for used activities
    Array.from(usedActivities).sort().forEach(activity => {
        const mapping = getXMCodeForActivity(activity);
        
        // Debug log for interview activities
        if (activity.toLowerCase().includes('interview')) {
            console.log('🔍 Interview activity mapping:', {
                activity: activity,
                lowercase: activity.toLowerCase().trim(),
                mapping: mapping
            });
        }
        
        const row = document.createElement('tr');
        row.className = 'activity-mapping-row';
        row.innerHTML = `
            <td class="activity-name">${activity}</td>
            <td class="activity-arrow">→</td>
            <td class="xm-code">${mapping.xmCode}</td>
            <td class="subtask-name">${mapping.subtask}</td>
        `;
        
        tbody.appendChild(row);
    });
}

// Toast notification function
// showToast - see consolidated version below

// Tab switching with XM summary refresh and persistence
function showTab(tabName) {
    // Fade out current tab
    const currentTab = document.querySelector('.tab-content:not(.hidden)');
    if (currentTab) {
        currentTab.style.opacity = '0';
        setTimeout(() => {
            currentTab.classList.add('hidden');
        }, 150);
    }
    
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
    });
    
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
    });
    
    // Show selected tab with fade in
    setTimeout(() => {
        const selectedTab = document.getElementById(tabName);
        selectedTab.classList.remove('hidden');
        selectedTab.style.opacity = '0';
        setTimeout(() => {
            selectedTab.style.opacity = '1';
        }, 50);
    }, 150);
    
    // Add active class to corresponding nav item
    const activeNavItem = document.querySelector(`[data-tab="${tabName}"]`);
    if (activeNavItem) {
        activeNavItem.classList.add('active');
    }
    
    // Save current tab to localStorage
    localStorage.setItem('currentTab', tabName);
    
    // Refresh XM summary when switching to summary tab
    if (tabName === 'summary') {
        showLoadingOverlay('Generating summary...');
        setTimeout(() => { try { refreshXMSummary(); } finally { hideLoadingOverlay(); } }, 20);
    }
    
    // Generate reporting analytics when switching to reporting tab
    if (tabName === 'reporting') {
        showLoadingOverlay('Generating analytics...');
        setTimeout(() => { try { generateReportingAnalytics(); } finally { hideLoadingOverlay(); } }, 20);
    }

    // Render wellness leave tracker when switching to wellness tab
    if (tabName === 'wellness') {
        renderWellnessTab();
    }

    // Update page title
    const titles = { calendar: 'Daily Activities', todos: "To Do's", summary: 'XM Codes Summary', reporting: 'Reporting', devspend: 'Dev Spend', wellness: 'Wellness Leave' };
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = titles[tabName] || 'Daily Activities';
}

// Load saved tab on page load
function loadSavedTab() {
    const savedTab = localStorage.getItem('currentTab') || 'calendar';
    console.log('=== LOADING SAVED TAB ===');
    console.log('Saved tab:', savedTab);
    
    // Validate saved tab exists
    const validTabs = ['calendar', 'summary', 'reporting', 'devspend', 'wellness'];
    const activeTab = validTabs.includes(savedTab) ? savedTab : 'calendar';
    console.log('Active tab (after validation):', activeTab);
    
    // Hide all tabs first
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
    });
    
    // Remove active class from all tab buttons
    const tabButtons = document.querySelectorAll('.tab');
    console.log('Found tab buttons:', tabButtons.length);
    
    tabButtons.forEach((tab, index) => {
        tab.classList.remove('active');
    });
    
    // Show active tab content
    document.getElementById(activeTab).classList.remove('hidden');
    console.log('Showed tab content:', activeTab);
    
    // Add active class to correct tab button
    if (activeTab === 'calendar') {
        tabButtons[0].classList.add('active');
        console.log('Activated Daily Activities tab');
    } else if (activeTab === 'summary') {
        tabButtons[1].classList.add('active');
        console.log('Activated XM Codes Summary tab');
    } else if (activeTab === 'reporting') {
        tabButtons[2].classList.add('active');
        console.log('Activated Reporting tab');
    } else if (activeTab === 'devspend') {
        tabButtons[3].classList.add('active');
        console.log('Activated Dev Spend tab');
    }
    
    // Update localStorage with valid tab
    localStorage.setItem('currentTab', activeTab);
    
    // Refresh XM summary if summary tab is active (with delay to ensure data is loaded)
    if (activeTab === 'summary') {
        console.log('🔄 Scheduling XM summary refresh for summary tab');
        setTimeout(() => {
            console.log('🔄 Executing delayed XM summary refresh');
            refreshXMSummary();
        }, 1000);
    }
}

// getMonday, getWeekKey, getWeekNumber - see consolidated versions below

function updateSprintWeeks() {
    console.log('=== updateSprintWeeks DEBUG ===');
    
    // Get sprint data from sprintHistory via dropdown (single source of truth)
    const sprintName = document.getElementById('sprintDropdown')?.value;
    const sprints = JSON.parse(localStorage.getItem('sprintHistory') || '[]');
    const currentSprint = sprints.find(s => s.name === sprintName) || {};
    let sprintStart = currentSprint.startDate || document.getElementById('sprintStart').value;
    let sprintEnd = currentSprint.endDate || document.getElementById('sprintEnd').value;
    console.log('Using sprint data from sprintHistory:', sprintStart, 'to', sprintEnd);
    
    const currentWeek = new Date(document.getElementById('weekStart').value);
    const today = new Date();
    
    console.log('Today:', today);
    console.log('Current Week Start:', document.getElementById('weekStart').value);
    
    if (sprintStart && sprintEnd) {
        const startDate = new Date(sprintStart);
        const endDate = new Date(sprintEnd);
        
        // Use Sprint 14 week structure if available
        if (currentSprint.weeks && currentSprint.weeks.length > 0) {
            console.log('Using predefined sprint weeks:', currentSprint.weeks);
            
            const currentWeekStart = document.getElementById('weekStart').value;
            let weekNumber = 1;
            let weekProgress = 0;
            
            // Find which week we're in
            for (let i = 0; i < currentSprint.weeks.length; i++) {
                const week = currentSprint.weeks[i];
                if (week.weekStart === currentWeekStart) {
                    weekNumber = i + 1;
                    
                    // Calculate progress within this week
                    const weekStart = new Date(week.weekStart);
                    const weekEnd = new Date(week.weekEnd);
                    
                    if (today >= weekStart && today <= weekEnd) {
                        const daysPassed = Math.floor((today - weekStart) / (1000 * 60 * 60 * 24));
                        const weekDays = Math.floor((weekEnd - weekStart) / (1000 * 60 * 60 * 24)) + 1;
                        const weekProgressPercent = ((daysPassed + 1) / weekDays) * 100;
                        
                        // Overall progress: completed weeks + current week progress
                        const completedWeeksProgress = ((weekNumber - 1) / currentSprint.weeks.length) * 100;
                        const currentWeekProgress = (weekProgressPercent / currentSprint.weeks.length);
                        weekProgress = completedWeeksProgress + currentWeekProgress;
                        
                        console.log(`Found in Week ${weekNumber}: ${week.weekStart} to ${week.weekEnd}`);
                        console.log('Days passed in week:', daysPassed + 1, 'Week days:', weekDays);
                        console.log('Week progress percent:', weekProgressPercent, 'Overall progress:', weekProgress);
                    } else {
                        // If not in current week, calculate based on position
                        weekProgress = (weekNumber / currentSprint.weeks.length) * 100;
                        console.log(`Week ${weekNumber} not current, progress:`, weekProgress);
                    }
                    break;
                }
            }
            
            console.log('SETTING weekNumber to:', weekNumber);
            console.log('SETTING weekPercentage to:', Math.round(weekProgress) + '%');
            
            // Update displays
            document.getElementById('weekNumber').textContent = weekNumber;
            document.getElementById('totalWeeks').textContent = currentSprint.weeks.length;
            
            // Both percentage displays should show the same value
            const progressPercent = Math.round(weekProgress) + '%';
            
            const sprintPercentageEl = document.getElementById('sprintWeekPercentage');
            if (sprintPercentageEl) {
                sprintPercentageEl.textContent = progressPercent;
            }
            
            const weekProgressPercentEl = document.getElementById('weekProgressPercent');
            if (weekProgressPercentEl) {
                weekProgressPercentEl.textContent = progressPercent;
            }
            
            const progressFill = document.getElementById('weekProgressFill');
            if (progressFill) {
                progressFill.style.width = weekProgress + '%';
            }
            
            // Update week status
            const weekStatusEl = document.getElementById('weekStatus');
            if (weekStatusEl) {
                const today = new Date();
                const weekStart = new Date(currentSprint.weeks[weekNumber - 1].weekStart);
                const weekEnd = new Date(currentSprint.weeks[weekNumber - 1].weekEnd);
                
                if (today < weekStart) {
                    weekStatusEl.textContent = 'Upcoming';
                } else if (today > weekEnd) {
                    weekStatusEl.textContent = 'Completed';
                } else {
                    weekStatusEl.textContent = 'In Progress';
                }
            }
            
        } else {
            // Fallback to original calculation
            console.log('No predefined weeks, using original calculation');
            // ... original calculation code here
        }
    } else {
        // Default values if no sprint dates set
        document.getElementById('weekNumber').textContent = '1';
        document.getElementById('totalWeeks').textContent = '3';
        console.log('No sprint dates, using defaults');
    }
    
    console.log('=== updateSprintWeeks COMPLETE ===');
}

function updateWeekDates(mondayDate) {
    console.log('📅 updateWeekDates called with:', mondayDate);
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    days.forEach((day, index) => {
        const currentDate = new Date(mondayDate);
        currentDate.setDate(mondayDate.getDate() + index);
        
        const dateElement = document.getElementById(day + 'Date');
        if (dateElement) {
            const formattedDate = `${months[currentDate.getMonth()]} ${currentDate.getDate()}`;
            dateElement.textContent = formattedDate;
            console.log(`  ${day}: ${formattedDate}`);
        }
    });
    
    updateSprintWeeks();
}

function switchToWeek(weekStart) {
    console.log('🔄 switchToWeek() called with:', weekStart);
    showLoadingOverlay('Switching week...');

    // Use setTimeout to let the overlay render before heavy DOM work
    setTimeout(() => {
    try {
    
    // Get current week key before switching (use proper format)
    const currentWeekKey = getCurrentWeekKey();
    
    // Get uncompleted todos before saving current week data
    const uncompletedTodos = getUncompletedTodos();
    
    // Save current week data before switching
    saveCurrentWeekData();
    
    // Update current week
    const monday = getMonday(weekStart);
    const newWeekKey = getWeekKey(monday);
    console.log('📅 Switching to week key:', newWeekKey);
    
    // Determine if we're moving forward (compare dates, not week keys)
    let currentDate, newDate, isMovingForward = true;
    
    try {
        // Try to parse currentWeekKey as date, fallback to current date if invalid
        currentDate = currentWeekKey ? new Date(currentWeekKey) : new Date();
        if (isNaN(currentDate.getTime())) {
            console.log('⚠️ Invalid currentWeekKey:', currentWeekKey, 'using current date');
            currentDate = new Date();
        }
        
        newDate = new Date(monday);
        if (isNaN(newDate.getTime())) {
            console.log('⚠️ Invalid monday date:', monday);
            newDate = new Date();
        }
        
        isMovingForward = newDate > currentDate;
    } catch (error) {
        console.log('⚠️ Date comparison error:', error, 'defaulting to forward=true');
        isMovingForward = true;
    }
    
    console.log('📈 Moving forward?', isMovingForward, 'from', currentWeekKey, 'to', 
        (monday && !isNaN(monday.getTime())) ? monday.toISOString().split('T')[0] : 'Invalid Date');
    
    // Update global current week key
    window.currentWeekKey = newWeekKey;
    
    // Update UI
    updateWeekDates(monday);
    
    // Load RTO data FIRST before any other functions
    console.log('🏢 About to load RTO data...');
    if (typeof loadRTOData === 'function') {
        loadRTOData();
        console.log('✅ loadRTOData() called');
    } else {
        console.log('❌ loadRTOData function not found');
    }
    
    // Load data for new week
    loadWeekData(newWeekKey);
    
    // Handle todos based on direction
    if (isMovingForward) {
        console.log('➡️ Carrying over todos (moving forward)');
        carryOverTodos(uncompletedTodos, newWeekKey);
    } else {
        console.log('⏸️ Skipping todo carryover (navigating to previous week)');
        console.log('🧹 Loading original todos for this week (no carryovers)');
        // Load original todos for this week from storage, but filter out carried over ones
        const weekData = weekHistory[newWeekKey] || {};
        const originalTodos = weekData.originalTodos || [];
        console.log('📋 Found', originalTodos.length, 'original todos for this week');
        loadTodos({ todos: originalTodos });
    }
    
    calculateAllTotals();
    } finally { hideLoadingOverlay(); }
    }, 20);
}

function previousWeek() {
    const currentDate = new Date(document.getElementById('weekStart').value);
    const previousDate = new Date(currentDate);
    previousDate.setDate(currentDate.getDate() - 7);
    
    const previousWeekKey = getWeekKey(previousDate);
    
    // Check if data exists for previous week
    if (weekHistory[previousWeekKey]) {
        document.getElementById('weekStart').value = previousDate.toISOString().split('T')[0];
        switchToWeek(previousDate);
    } else {
        showToast('No data available for previous week', 'warning');
    }
}

function nextWeek() {
    const currentDate = new Date(document.getElementById('weekStart').value);
    const nextDate = new Date(currentDate);
    nextDate.setDate(currentDate.getDate() + 7);
    
    const nextWeekKey = getWeekKey(nextDate);
    
    // Check if data exists for next week
    if (weekHistory[nextWeekKey]) {
        document.getElementById('weekStart').value = nextDate.toISOString().split('T')[0];
        switchToWeek(nextDate);
    } else {
        showToast('No data available for next week', 'warning');
    }
}

function addNewWeek() {
    console.log('🚀 === addNewWeek() STARTED ===');
    
    try {
        // Get current sprint from dropdown
        const sprintName = document.getElementById('sprintDropdown')?.value;
        if (!sprintName) {
            showToast('Please select a sprint first', 'warning');
            return;
        }
        
        // Get sprint data from sprintHistory
        const sprints = JSON.parse(localStorage.getItem('sprintHistory') || '[]');
        const currentSprint = sprints.find(s => s.name === sprintName);
        
        if (!currentSprint || !currentSprint.weeks || currentSprint.weeks.length === 0) {
            showToast('No weeks defined for this sprint', 'warning');
            return;
        }
        
        // Find the next week after the last existing week
        const lastWeek = currentSprint.weeks[currentSprint.weeks.length - 1];
        const lastWeekEnd = new Date(lastWeek.weekEnd || lastWeek.endDate);
        const newWeekStart = new Date(lastWeekEnd);
        newWeekStart.setDate(newWeekStart.getDate() + 1);
        
        // Ensure it's a Monday
        while (newWeekStart.getDay() !== 1) {
            newWeekStart.setDate(newWeekStart.getDate() + 1);
        }
        
        const newWeekEnd = new Date(newWeekStart);
        newWeekEnd.setDate(newWeekEnd.getDate() + 4); // Friday
        
        const weekStartStr = newWeekStart.toISOString().split('T')[0];
        const weekEndStr = newWeekEnd.toISOString().split('T')[0];
        const weekNumber = currentSprint.weeks.length + 1;
        
        // Add week to sprint
        currentSprint.weeks.push({
            weekStart: weekStartStr,
            weekEnd: weekEndStr,
            weekNumber: weekNumber
        });
        
        // Save updated sprint
        const sprintIndex = sprints.findIndex(s => s.name === sprintName);
        if (sprintIndex !== -1) {
            sprints[sprintIndex] = currentSprint;
            localStorage.setItem('sprintHistory', JSON.stringify(sprints));
        }
        
        // Switch to the new week
        document.getElementById('weekStart').value = weekStartStr;
        if (typeof loadSprintWeeks === 'function') loadSprintWeeks();
        if (typeof switchToWeek === 'function') switchToWeek(newWeekStart);
        
        showToast(`Week ${weekNumber} added (${weekStartStr})`, 'success');
        console.log('✅ === addNewWeek() COMPLETED ===');
        
    } catch (error) {
        console.error('Error in addNewWeek():', error);
    }
}

function addActivity(day) {
    console.log('=== ADDING NEW ACTIVITY ===');
    console.log('Adding activity to:', day);
    
    const container = document.getElementById(day + 'Activities');
    console.log(`${day} container BEFORE adding:`, container.querySelectorAll('.activity-row').length, 'rows');
    
    const activityRow = document.createElement('div');
    activityRow.className = 'activity-row';
    activityRow.innerHTML = `
        <button class="remove-btn" onclick="removeActivity(this)">×</button>
        <div style="position: relative;">
            <input type="text" class="activity-input" placeholder="Activity name">
            <div class="autocomplete-dropdown"></div>
        </div>
        <div class="time-group">
            <input type="time" class="start-time">
            <span>-</span>
            <input type="time" class="end-time">
        </div>
        <div class="activity-total">0.00h</div>
    `;
    container.prepend(activityRow);
    
    console.log(`${day} container AFTER adding:`, container.querySelectorAll('.activity-row').length, 'rows');
    
    // Add autocomplete to the new input
    const activityInput = activityRow.querySelector('.activity-input');
    setupAutocomplete(activityInput);
    
    // Setup AM/PM display for time inputs
    setupTimeInputAMPM(activityRow.querySelector('.start-time'));
    setupTimeInputAMPM(activityRow.querySelector('.end-time'));
    
    // Add XM code conflict validation on blur
    activityInput.addEventListener('blur', function() {
        const activityName = this.value.trim();
        if (activityName) {
            const matches = checkMultipleXMMatches(activityName);
            if (matches.length > 1) {
                // Show conflict modal - let user resolve, don't delete their data
                showXMConflictModal(activityName, matches, this);
                return;
            }
        }
    });
    
    // Add auto-focus from start time to end time
    const startTimeInput = activityRow.querySelector('.start-time');
    startTimeInput.addEventListener('blur', function() {
        if (this.value) {
            const endTimeInput = activityRow.querySelector('.end-time');
            if (endTimeInput && !endTimeInput.value) {
                setTimeout(() => endTimeInput.focus(), 100);
            }
        }
    });
    
    // Add Enter/Escape key navigation from start-time to end-time
    startTimeInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const endTimeInput = activityRow.querySelector('.end-time');
            endTimeInput.focus();
        } else if (e.key === 'Escape' && !activityInput.value.trim() && !this.value) {
            activityRow.remove();
            manualSave();
        }
    });
    
    // Focus on the activity name field
    activityInput.focus();
    
    // Add Enter/Escape key behavior to end time
    const endTimeInput = activityRow.querySelector('.end-time');
    endTimeInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.blur();
            manualSave();
        } else if (e.key === 'Escape' && !activityInput.value.trim() && !startTimeInput.value && !this.value) {
            activityRow.remove();
            manualSave();
        }
    });
    
    // Add change listeners to time inputs to trigger calculations
    startTimeInput.addEventListener('change', function() {
        calculateActivityHours(this);
    });
    
    endTimeInput.addEventListener('change', function() {
        calculateActivityHours(this);
    });
    
    console.log('=== NEW ACTIVITY ADDED - USE SAVE BUTTON TO SAVE ===');
}

function addActivityWithoutSave(day) {
    const container = document.getElementById(day + 'Activities');
    const activityRow = document.createElement('div');
    activityRow.className = 'activity-row';
    activityRow.innerHTML = `
        <button class="remove-btn" onclick="removeActivity(this)">×</button>
        <div style="position: relative;">
            <input type="text" class="activity-input" placeholder="Activity name">
            <div class="autocomplete-dropdown"></div>
        </div>
        <div class="time-group">
            <input type="time" class="start-time">
            <span>-</span>
            <input type="time" class="end-time">
        </div>
        <div class="activity-total">0.00h</div>
    `;
    container.prepend(activityRow);
    
    // Add autocomplete to the new input
    const activityInput = activityRow.querySelector('.activity-input');
    setupAutocomplete(activityInput);
    
    // Setup AM/PM display for time inputs
    setupTimeInputAMPM(activityRow.querySelector('.start-time'));
    setupTimeInputAMPM(activityRow.querySelector('.end-time'));
    
    // Add Enter key navigation from start-time to end-time
    const startTimeInput = activityRow.querySelector('.start-time');
    startTimeInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const endTimeInput = activityRow.querySelector('.end-time');
            endTimeInput.focus();
        } else if (e.key === 'Escape' && !activityInput.value.trim() && !this.value) {
            activityRow.remove();
            manualSave();
        }
    });
    
    // Add Enter/Escape key behavior to end time
    const endTimeInput = activityRow.querySelector('.end-time');
    endTimeInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.blur();
            manualSave();
        } else if (e.key === 'Escape' && !activityInput.value.trim() && !startTimeInput.value && !this.value) {
            activityRow.remove();
            manualSave();
        }
    });
    
    // Add change listeners to time inputs to trigger calculations
    startTimeInput.addEventListener('change', function() {
        calculateActivityHours(this);
    });
    
    endTimeInput.addEventListener('change', function() {
        calculateActivityHours(this);
    });
}

function setupAutocomplete(input) {
    const dropdown = input.nextElementSibling;
    let selectedIndex = -1;
    
    input.addEventListener('input', function() {
        const value = this.value.toLowerCase();
        dropdown.innerHTML = '';
        selectedIndex = -1;
        
        // Combine activity keywords and activity history
        const allActivities = [...activityKeywords, ...Array.from(activityHistory)];
        const uniqueActivities = [...new Set(allActivities)];
        
        let matches = [];
        if (value.length === 0) {
            // Show recent activity history when no input
            matches = Array.from(activityHistory).slice(-8);
        } else {
            matches = uniqueActivities
                .filter(activity => activity.toLowerCase().includes(value))
                .slice(0, 8);
        }
        
        if (matches.length > 0) {
            matches.forEach((activity, index) => {
                const item = document.createElement('div');
                item.className = 'autocomplete-item';
                item.textContent = activity;
                item.addEventListener('click', () => {
                    input.value = activity;
                    dropdown.style.display = 'none';
                    addToActivityHistory(activity);
                    focusNextField(input);
                });
                dropdown.appendChild(item);
            });
            dropdown.style.display = 'block';
        } else {
            dropdown.style.display = 'none';
        }
    });
    
    input.addEventListener('keydown', function(e) {
        const items = dropdown.querySelectorAll('.autocomplete-item');
        
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
            updateSelection(items);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            selectedIndex = Math.max(selectedIndex - 1, -1);
            updateSelection(items);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (selectedIndex >= 0) {
                items[selectedIndex].click();
            } else {
                addToActivityHistory(this.value);
                dropdown.style.display = 'none';
                focusNextField(this);
            }
        } else if (e.key === 'Tab') {
            addToActivityHistory(this.value);
            dropdown.style.display = 'none';
            // Let tab naturally move to next field
        } else if (e.key === 'Escape') {
            dropdown.style.display = 'none';
            selectedIndex = -1;
        }
    });
    
    input.addEventListener('blur', function() {
        setTimeout(() => {
            dropdown.style.display = 'none';
            addToActivityHistory(this.value);
        }, 200);
    });
    
    function updateSelection(items) {
        items.forEach((item, index) => {
            item.classList.toggle('selected', index === selectedIndex);
        });
    }
}

function focusNextField(currentInput) {
    const activityRow = currentInput.closest('.activity-row');
    const startTimeInput = activityRow.querySelector('.start-time');
    if (startTimeInput) {
        startTimeInput.focus();
    }
}

function addToActivityHistory(activity) {
    if (activity && activity.trim()) {
        activityHistory.add(activity.trim());
        localStorage.setItem('activityHistory', JSON.stringify(Array.from(activityHistory)));
    }
}

function loadActivityHistory() {
    const saved = localStorage.getItem('activityHistory');
    if (saved) {
        activityHistory = new Set(JSON.parse(saved));
    }
}

function removeActivity(button) {
    const activityRow = button.parentElement;
    const day = activityRow.closest('.day-column').dataset.day;
    activityRow.remove();
    calculateDayTotal(day);
    calculateWeekTotal();
    
    // Update all progress indicators
    updateProgressContainer();
    updateProductivityCards();
    updateTotalsGrid();
    updateTrendDirection();
    
    // Update holiday badge after removal
    if (typeof updateDayBadgeAndHeader === 'function') {
        updateDayBadgeAndHeader(day);
    }
    
    // Auto-save after removal
    saveCurrentWeekData();
    console.log('Activity removed - auto-save triggered');
}

function calculateActivityHours(input) {
    // Skip calculations if user is typing in time fields
    if (window.skipCalculations) {
        return;
    }
    
    const activityRow = input.closest('.activity-row');
    
    // Skip if activity is cancelled
    if (activityRow.classList.contains('cancelled')) {
        return;
    }
    
    const startTime = activityRow.querySelector('.start-time').value;
    const endTime = activityRow.querySelector('.end-time').value;
    const totalElement = activityRow.querySelector('.activity-total');
    
    if (startTime && endTime) {
        const start = new Date('2000-01-01 ' + startTime);
        const end = new Date('2000-01-01 ' + endTime);
        
        let hours = (end - start) / (1000 * 60 * 60);
        if (hours < 0) hours += 24; // Handle overnight activities
        
        totalElement.textContent = hours.toFixed(2) + 'h';
    } else {
        totalElement.textContent = '0.00h';
    }
    
    // Update day total
    const day = activityRow.closest('.day-column').dataset.day;
    calculateDayTotal(day);
    
    // Auto-sort activities by start time when both times are filled
    if (startTime && endTime) {
        setTimeout(() => arrangeActivitiesByTime(day), 150);
    }
    
    // Call both calculation systems to ensure everything updates
    if (typeof updateProgressContainer === 'function') {
        updateProgressContainer();
    }
    if (typeof updateProductivityCards === 'function') {
        updateProductivityCards();
    }
    
    // Update trend direction when activities change
    if (typeof updateTrendDirection === 'function') {
        updateTrendDirection();
    }
}

function calculateDayTotal(day) {
    const container = document.getElementById(day + 'Activities');
    const activities = container.querySelectorAll('.activity-row');
    let dayTotal = 0;
    
    activities.forEach(activity => {
        // Skip cancelled activities
        if (activity.classList.contains('cancelled')) {
            return;
        }
        
        // Recalculate from start/end times instead of reading displayed value
        const startTime = activity.querySelector('.start-time').value;
        const endTime = activity.querySelector('.end-time').value;
        
        if (startTime && endTime) {
            const start = new Date('2000-01-01 ' + startTime);
            const end = new Date('2000-01-01 ' + endTime);
            let hours = (end - start) / (1000 * 60 * 60);
            if (hours < 0) hours += 24; // Handle overnight activities
            dayTotal += hours;
        }
    });
    
    const totalElement = document.getElementById(day + 'Total');
    if (totalElement) {
        totalElement.textContent = dayTotal.toFixed(2);
    }
    return dayTotal;
}

function calculateAllTotals() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    days.forEach(day => calculateDayTotal(day));
    calculateWeekTotal();
    
    // Update analytics cards
    updateAnalyticsCards();
}

function calculateWeekTotal() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    let weekTotal = 0;
    let daysWorked = 0;
    
    days.forEach(day => {
        const dayTotalElement = document.getElementById(day + 'Total');
        const dayTotal = parseFloat(dayTotalElement.textContent) || 0;
        weekTotal += dayTotal;
        if (dayTotal > 0) daysWorked++;
    });
    
    // Update weekly hours card
    document.getElementById('weekTotal').textContent = weekTotal.toFixed(2);
    const percentage = Math.min((weekTotal / 40) * 100, 100);
    const workHoursPercentageEl = document.getElementById('workHoursPercentage');
    if (workHoursPercentageEl) {
        workHoursPercentageEl.textContent = percentage.toFixed(0) + '%';
    }
    document.getElementById('weekProgress').style.width = percentage + '%';
    
    // Update remaining hours card
    const targetHours = 40;
    // Safety check - skip if elements don't exist yet
    if (!document.getElementById('weekTotal')) {
        console.log('Week total elements not ready, skipping calculation');
        return;
    }
    
    const hoursNeeded = targetHours - weekTotal;
    const hoursNeededElement = document.getElementById('hoursNeeded');
    const hoursStatusElement = document.getElementById('hoursStatus');
    const remainingCard = document.querySelector('.hours-needed');
    
    // Safety check for card elements
    if (!remainingCard) {
        console.log('Remaining card not found, skipping card styling');
        return;
    }
    
    const cardTitle = remainingCard.querySelector('.card-title');
    
    // Remove existing status classes
    remainingCard.classList.remove('complete', 'overtime', 'undertime');
    
    if (hoursNeeded > 0) {
        hoursNeededElement.textContent = hoursNeeded.toFixed(2);
        hoursStatusElement.textContent = 'hours remaining';
        cardTitle.textContent = 'Remaining';
        remainingCard.classList.add('undertime');
    } else if (hoursNeeded < 0) {
        const overtimeHours = Math.abs(hoursNeeded);
        hoursNeededElement.textContent = overtimeHours.toFixed(2);
        hoursStatusElement.textContent = 'exceeded from 40hrs target';
        cardTitle.textContent = 'Overtime';
        remainingCard.classList.add('overtime');
    } else {
        hoursNeededElement.textContent = '0.00';
        hoursStatusElement.textContent = 'target reached!';
        cardTitle.textContent = 'Complete';
        remainingCard.classList.add('complete');
    }
    
    // Update days worked
    const daysWorkedElement = document.getElementById('daysWorked');
    if (daysWorkedElement) {
        daysWorkedElement.textContent = daysWorked + ' of 5';
    }
    
    // Update productivity card
    const dailyAverage = daysWorked > 0 ? weekTotal / daysWorked : 0;
    const dailyAverageElement = document.getElementById('dailyAverage');
    if (dailyAverageElement) {
        dailyAverageElement.textContent = dailyAverage.toFixed(2);
    }
}

function addTaskRow() {
    const container = document.getElementById('tasksContainer');
    const row = document.createElement('div');
    row.className = 'task-row';
    row.innerHTML = `
        <input type="text" class="task-input" placeholder="Task name">
        <input type="time" class="time-input">
        <input type="time" class="time-input">
        <input type="time" class="time-input">
        <input type="time" class="time-input">
        <input type="time" class="time-input">
        <div class="total-cell">0.00</div>
    `;
    container.appendChild(row);
}

function addXMRow() {
    const container = document.getElementById('xmContainer');
    const row = document.createElement('div');
    row.className = 'xm-row';
    row.innerHTML = `
        <input type="text" class="xm-code" placeholder="XM Code" style="border: 1px solid #ddd;">
        <input type="number" class="hours-input" step="0.25" value="0" onchange="updateTotals()">
        <input type="number" class="hours-input" step="0.25" value="0" onchange="updateTotals()">
        <input type="number" class="hours-input" step="0.25" value="0" onchange="updateTotals()">
        <input type="number" class="hours-input" step="0.25" value="0" onchange="updateTotals()">
        <input type="number" class="hours-input" step="0.25" value="0" onchange="updateTotals()">
        <div class="total-cell">0.00</div>
    `;
    container.appendChild(row);
    
    // Add subtask row
    const subtaskRow = document.createElement('div');
    subtaskRow.className = 'xm-row';
    subtaskRow.innerHTML = `
        <input type="text" class="subtask" placeholder="Subtask" style="border: 1px solid #ddd;">
        <div></div><div></div><div></div><div></div><div></div><div></div>
    `;
    container.appendChild(subtaskRow);
}

function updateTotals() {
    const rows = document.querySelectorAll('#xmContainer .xm-row');
    let totals = [0, 0, 0, 0, 0];
    
    rows.forEach(row => {
        const inputs = row.querySelectorAll('.hours-input');
        if (inputs.length > 0) {
            let rowTotal = 0;
            inputs.forEach((input, index) => {
                const value = parseFloat(input.value) || 0;
                totals[index] += value;
                rowTotal += value;
            });
            const totalCell = row.querySelector('.total-cell');
            if (totalCell) totalCell.textContent = rowTotal.toFixed(2);
        }
    });
    
    document.getElementById('totalMon').textContent = totals[0].toFixed(2);
    document.getElementById('totalTue').textContent = totals[1].toFixed(2);
    document.getElementById('totalWed').textContent = totals[2].toFixed(2);
    document.getElementById('totalThu').textContent = totals[3].toFixed(2);
    document.getElementById('totalFri').textContent = totals[4].toFixed(2);
    document.getElementById('totalWeek').textContent = totals.reduce((a, b) => a + b, 0).toFixed(2);
}

// Auto-save function (silent)
function autoSave() {
    saveCurrentWeekData();
    saveSprintSettings();
}

// Manual save function with toast
function manualSave() {
    console.log('=== MANUAL SAVE BUTTON CLICKED ===');
    
    // Show loading state
    const saveBtn = document.querySelector('.save-btn');
    showLoading(saveBtn);
    
    // Simulate async save with smooth transition
    setTimeout(() => {
        saveCurrentWeekData();
        saveSprintSettings();
        hideLoading(saveBtn);
        // Checkmark microinteraction
        saveBtn.classList.add('saved');
        setTimeout(() => saveBtn.classList.remove('saved'), 800);
        showToast('Data saved successfully!', 'success');
    }, 300);
}

// Make backup function
function makeBackup() {
    showLoadingOverlay('Creating backup...');
    // Get current date for filename
    const now = new Date();
    const dateStr = now.getFullYear() + 
                   String(now.getMonth() + 1).padStart(2, '0') + 
                   String(now.getDate()).padStart(2, '0') + '_' +
                   String(now.getHours()).padStart(2, '0') + 
                   String(now.getMinutes()).padStart(2, '0');
    
    const filename = `personalDailyTracker_${dateStr}.zip`;
    
    // Create zip file with embedded content
    const zip = new JSZip();
    
    // Get current HTML content
    const htmlContent = document.documentElement.outerHTML;
    
    // Get CSS content from style element or link
    const cssContent = Array.from(document.styleSheets)
        .map(sheet => {
            try {
                return Array.from(sheet.cssRules).map(rule => rule.cssText).join('\n');
            } catch (e) {
                return '/* CSS content not accessible */';
            }
        }).join('\n');
    
    // Get JS content (current script content)
    const jsContent = `// Personal Daily Tracker JavaScript
// Generated backup on ${new Date().toISOString()}
${document.querySelector('script[src="script.js"]') ? '// Original script.js content' : ''}`;
    
    // Add files to zip
    zip.file('index.html', htmlContent);
    zip.file('styles.css', cssContent);
    zip.file('script.js', jsContent);
    zip.file('README.txt', `Personal Daily Tracker Backup
Created: ${new Date().toISOString()}
Files: index.html, styles.css, script.js

To restore: Extract all files to a folder and open index.html in a web browser.`);
    
    // Generate and download zip
    zip.generateAsync({type: 'blob'})
        .then(content => {
            const url = URL.createObjectURL(content);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            showToast(`Full backup saved: ${filename}`, 'success');
            hideLoadingOverlay();
        })
        .catch(error => {
            console.error('Backup failed:', error);
            showToast('Backup failed', 'error');
            hideLoadingOverlay();
        });
}

// Save sprint settings separately
function saveSprintSettings() {
    sprintSettings = {
        sprintName: document.getElementById('sprintName').value,
        sprintStart: document.getElementById('sprintStart').value,
        sprintEnd: document.getElementById('sprintEnd').value
    };
    localStorage.setItem('sprintSettings', JSON.stringify(sprintSettings));
}

// Load sprint settings
function loadSprintSettings() {
    const saved = localStorage.getItem('sprintSettings');
    if (saved) {
        sprintSettings = JSON.parse(saved);
        document.getElementById('sprintName').value = sprintSettings.sprintName || '';
        document.getElementById('sprintStart').value = sprintSettings.sprintStart || '';
        document.getElementById('sprintEnd').value = sprintSettings.sprintEnd || '';
    }
}

// Save RTO settings to data object
function saveRTOSettings(data) {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    data.rto = {
        planned: {},
        confirmed: {}
    };
    
    days.forEach(day => {
        const checkbox = document.getElementById(`rto-${day}`);
        const dayHeader = document.getElementById(`${day}Header`);
        
        data.rto.planned[day] = checkbox ? checkbox.checked : false;
        data.rto.confirmed[day] = dayHeader ? dayHeader.classList.contains('rto-confirmed') : false;
    });
}

// Load RTO settings from data object
function loadRTOSettings(data) {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    
    if (data.rto) {
        days.forEach(day => {
            const checkbox = document.getElementById(`rto-${day}`);
            const dayHeader = document.getElementById(`${day}Header`);
            const rtoStatus = document.getElementById(`${day}RTO`);
            
            // Restore checkbox state
            if (checkbox && data.rto.planned[day]) {
                checkbox.checked = true;
            }
            
            // Restore confirmation state
            if (dayHeader && data.rto.confirmed[day]) {
                dayHeader.classList.add('rto-confirmed');
                dayHeader.classList.remove('rto-planned');
                if (rtoStatus) {
                    rtoStatus.textContent = '✅ RTO Confirmed';
                    rtoStatus.style.display = 'block';
                }
            } else if (dayHeader && checkbox && checkbox.checked) {
                dayHeader.classList.add('rto-planned');
                dayHeader.classList.remove('rto-confirmed');
                if (rtoStatus) {
                    rtoStatus.textContent = '🏢 RTO - Click to confirm';
                    rtoStatus.style.display = 'block';
                }
            }
        });
        
        // Update RTO card display
        if (typeof updateRTOCard === 'function') {
            updateRTOCard();
        }
    } else {
        // No RTO data - ensure all days show WFH badges
        days.forEach(day => {
            const wfhBadge = document.getElementById(`${day}WFH`);
            const rtoStatus = document.getElementById(`${day}RTO`);
            
            if (wfhBadge) wfhBadge.style.display = 'block';
            if (rtoStatus) rtoStatus.style.display = 'none';
        });
    }
}

// Save data to localStorage with week history
function saveCurrentWeekData() {
    console.log('=== SAVE CURRENT WEEK DATA DEBUG ===');
    console.log('Current week key:', currentWeekKey);
    console.log('Existing week history:', weekHistory[currentWeekKey]);
    
    // Arrange activities by time before saving
    arrangeAllActivitiesByTime();
    
    // Get existing data or create new
    const existingData = weekHistory[currentWeekKey] || {};
    const data = {
        weekStart: document.getElementById('weekStart').value,
        weekInfo: {
            sprintName: document.getElementById('sprintName').value,
            sprintStart: document.getElementById('sprintStart').value,
            sprintEnd: document.getElementById('sprintEnd').value
        },
        activities: {}, // Always start fresh for activities to reflect deletions
        xmCodes: existingData.xmCodes || [],
        todos: existingData.todos || []
    };
    
    console.log('Data object after initialization:', data);
    
    // Save todos
    saveTodos(data);
    
    // Save RTO settings
    saveRTOSettings(data);
    
    // Save activities for each day
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    days.forEach(day => {
        const container = document.getElementById(day + 'Activities');
        const activities = [];
        
        console.log(`Checking ${day} activities:`, container.querySelectorAll('.activity-row').length, 'rows found');
        
        container.querySelectorAll('.activity-row').forEach((row, index) => {
            const name = row.querySelector('.activity-input').value;
            const startTime = row.querySelector('.start-time').value;
            const endTime = row.querySelector('.end-time').value;
            const cancelled = row.classList.contains('cancelled');
            
            console.log(`${day} activity ${index}:`, { name, startTime, endTime });
            activities.push({ name, startTime, endTime, cancelled });
        });
        
        data.activities[day] = activities;
        console.log(`${day} total activities saved:`, activities.length);
    });
    
    // Save XM codes
    document.querySelectorAll('#xmContainer .xm-row').forEach(row => {
        const xmInput = row.querySelector('.xm-code input, .subtask input');
        const hourInputs = row.querySelectorAll('.hours-input');
        if (xmInput && hourInputs.length > 0) {
            data.xmCodes.push({
                code: xmInput.value,
                hours: Array.from(hourInputs).map(input => input.value)
            });
        }
    });
    
    // Store in week history
    weekHistory[currentWeekKey] = data;
    
    console.log('Final data object:', data);
    console.log('Week history after save:', weekHistory[currentWeekKey]);
    
    localStorage.setItem('dailyTrackerHistory', JSON.stringify(weekHistory));
    
    console.log('Saved to localStorage - dailyTrackerHistory');
    console.log('=== END SAVE CURRENT WEEK DATA DEBUG ===');
    
    console.log('Week history saved:', weekHistory[currentWeekKey]);
    
    // Save current week settings
    const currentWeekSettings = {
        weekStart: document.getElementById('weekStart').value,
        currentWeekKey: currentWeekKey
    };
    localStorage.setItem('currentWeekSettings', JSON.stringify(currentWeekSettings));
    
    console.log('Current week settings saved:', currentWeekSettings);
}

function loadWeekData(weekKey) {
    console.log('Loading week data for key:', weekKey);
    console.log('Available week history:', Object.keys(weekHistory));
    
    // Check unified storage first - derive key from sprint dropdown and weekKey parameter
    const sprintName = document.getElementById('sprintDropdown')?.value || document.getElementById('sprintName').value || '';
    const weekStart = document.getElementById('weekStart').value || '';
    const unifiedKey = sprintName && weekStart ? `DATA_${sprintName}_${weekStart}` : '';
    
    console.log('Checking unified key:', unifiedKey);
    
    const unifiedData = unifiedKey ? localStorage.getItem(unifiedKey) : null;
    
    if (unifiedData) {
        console.log('✅ Loading from unified storage:', unifiedKey);
        const data = JSON.parse(unifiedData);
        console.log('Unified data structure:', data);
        if (data.activities && Object.keys(data.activities).length > 0) {
            loadActivitiesFromData(data.activities);
            return;
        }
    } else {
        console.log('❌ No unified data found for key:', unifiedKey);
        // Try with empty sprint name (fallback)
        const fallbackKey = `DATA__${weekStart}`;
        console.log('Trying fallback key:', fallbackKey);
        const fallbackData = localStorage.getItem(fallbackKey);
        if (fallbackData) {
            console.log('✅ Loading from fallback unified storage:', fallbackKey);
            const data = JSON.parse(fallbackData);
            if (data.activities && Object.keys(data.activities).length > 0) {
                loadActivitiesFromData(data.activities);
                return;
            }
        }
    }
    
    if (weekHistory[weekKey]) {
        const data = weekHistory[weekKey];
        console.log('Found data for week:', data);
        console.log('Activities data structure:', data.activities);
        
        // Skip loading sprint settings during initial page load to prevent blinking
        // Sprint settings will only change when explicitly navigating to different weeks
        
        // Load sprint info when navigating to different weeks
        if (data.weekInfo) {
            document.getElementById('sprintName').value = data.weekInfo.sprintName || '';
            document.getElementById('sprintStart').value = data.weekInfo.sprintStart || '';
            document.getElementById('sprintEnd').value = data.weekInfo.sprintEnd || '';
            updateSprintWeeks();
        }
        
        // Load activities
        if (data.activities) {
            Object.keys(data.activities).forEach(day => {
                // Process day activities
                const container = document.getElementById(day + 'Activities');
                container.innerHTML = ''; // Clear existing
                
                console.log(`Loading ${day} activities:`, data.activities[day].length, 'activities');
                
                // Load all activities, including empty ones
                data.activities[day].forEach((activityData, index) => {
                    console.log(`Loading ${day} activity ${index}:`, activityData);
                    addActivityWithoutSave(day);
                    const lastRow = container.firstElementChild;
                    const activityInput = lastRow.querySelector('.activity-input');
                    activityInput.value = activityData.name || activityData.activity || '';
                    lastRow.querySelector('.start-time').value = activityData.startTime || '';
                    lastRow.querySelector('.end-time').value = activityData.endTime || '';
                    calculateActivityHours(lastRow.querySelector('.start-time'));
                    
                    // Add to activity history
                    const actName = activityData.name || activityData.activity;
                    if (actName) {
                        addToActivityHistory(actName);
                    }
                });
                
                console.log(`${day} container now has:`, container.querySelectorAll('.activity-row').length, 'rows');
            });
        }
        
        // Load todos for existing week
        loadTodos(data);
        
        // Load RTO settings
        loadRTOSettings(data);
        
        // Ensure WFH badges are visible if no RTO is set
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        days.forEach(day => {
            const rtoStatus = document.getElementById(`${day}RTO`);
            const wfhBadge = document.getElementById(`${day}WFH`);
            if (rtoStatus && wfhBadge && rtoStatus.style.display === 'none') {
                wfhBadge.style.display = 'block';
            }
        });
    } else {
        console.log('No data found for week:', weekKey);
        // New week - clear all activities
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        days.forEach(day => {
            const container = document.getElementById(day + 'Activities');
            container.innerHTML = '';
        });
        
        // Load todos for new week (empty)
        loadTodos({});
        
        // Load RTO settings for new week (empty)
        loadRTOSettings({});
        
        // Ensure WFH badges are visible for new weeks
        days.forEach(day => {
            const wfhBadge = document.getElementById(`${day}WFH`);
            if (wfhBadge) wfhBadge.style.display = 'block';
        });
    }
    
    calculateAllTotals();
    
    // Initialize WFH badges after loading week data
    setTimeout(initializeWFHBadges, 100);
}

// Helper function to load activities from data
function loadActivitiesFromData(activities) {
    console.log('Loading activities from unified data:', activities);
    
    Object.keys(activities).forEach(day => {
        const container = document.getElementById(day + 'Activities');
        container.innerHTML = ''; // Clear existing
        
        console.log(`Loading ${day} activities:`, activities[day].length, 'activities');
        
        activities[day].forEach((activityData, index) => {
            console.log(`Loading ${day} activity ${index}:`, activityData);
            addActivityWithoutSave(day);
            const lastRow = container.firstElementChild;
            const activityInput = lastRow.querySelector('.activity-input');
            activityInput.value = activityData.name || activityData.activity || '';
            lastRow.querySelector('.start-time').value = activityData.startTime || '';
            lastRow.querySelector('.end-time').value = activityData.endTime || '';
            calculateActivityHours(lastRow.querySelector('.start-time'));
            
            // Add to activity history
            const actName = activityData.name || activityData.activity;
            if (actName) {
                addToActivityHistory(actName);
            }
        });
        
        console.log(`${day} container now has:`, container.querySelectorAll('.activity-row').length, 'rows');
    });
    
    calculateAllTotals();
    
    // Setup Enter behavior for existing end time inputs
    document.querySelectorAll('.end-time').forEach(input => {
        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.blur();
                manualSave();
            }
        });
    });
}

function loadAllData() {
    // Load sprint settings first
    loadSprintSettings();
    
    // Load activity history
    loadActivityHistory();
    
    // Load week history
    const saved = localStorage.getItem('dailyTrackerHistory');
    if (saved) {
        weekHistory = JSON.parse(saved);
    }
    
    // Load week history from localStorage
    const savedHistory = localStorage.getItem('dailyTrackerHistory');
    if (savedHistory) {
        weekHistory = JSON.parse(savedHistory);
    }
    
    // Load sprint settings from localStorage
    const savedSprint = localStorage.getItem('sprintSettings');
    if (savedSprint) {
        sprintSettings = JSON.parse(savedSprint);
        document.getElementById('sprintName').value = sprintSettings.sprintName || '';
        document.getElementById('sprintStart').value = sprintSettings.sprintStart || '';
        document.getElementById('sprintEnd').value = sprintSettings.sprintEnd || '';
    }
    
    // Load current week settings - ALWAYS use current week based on today's date
    const today = new Date();
    const currentSprint = JSON.parse(localStorage.getItem('currentSprint') || '{}');
    
    // Find which week we're in based on current sprint
    let currentWeekStart = null;
    if (currentSprint.weeks && currentSprint.weeks.length > 0) {
        // Find the week that contains today
        for (const week of currentSprint.weeks) {
            const weekStart = new Date(week.weekStart);
            const weekEnd = new Date(week.weekEnd);
            if (today >= weekStart && today <= weekEnd) {
                currentWeekStart = week.weekStart;
                break;
            }
        }
    }
    
    // If no matching week found in sprint, use Monday of current week
    if (!currentWeekStart) {
        const weekStart = getMonday(today);
        currentWeekStart = weekStart.toISOString().split('T')[0];
    }
    
    // Set the current week
    document.getElementById('weekStart').value = currentWeekStart;
    currentWeekKey = getWeekKey(new Date(currentWeekStart));
    
    console.log('📅 Initialized to current week:', currentWeekStart, 'Key:', currentWeekKey);

    // DISABLED: Conflicting data loading system
    // All data loading is now handled by the unified system in index.html
    console.log('⚠️ Old data loading system disabled - using unified system instead');
    
    // Setup autocomplete for existing activity inputs
    document.querySelectorAll('.activity-input').forEach(input => {
        setupAutocomplete(input);
    });
    
    calculateAllTotals();
    updateSprintWeeks();
    
    // Clear any stale activity data and resave current state
    clearAndResaveActivities();
    
    // Attach context menu handlers to loaded activities
    if (typeof attachContextMenuHandlers === 'function') {
        attachContextMenuHandlers();
    }
    
    // REMOVED: No save during loading process
    console.log('=== DATA LOADING COMPLETE - NO SAVE TRIGGERED ===');
}

// Auto-save every 10 seconds for better data retention - DISABLED FOR DEBUGGING
// setInterval(() => {
//     autoSave();
// }, 10000);

// Save on page unload - DISABLED FOR DEBUGGING
// window.addEventListener('beforeunload', () => {
//     autoSave();
// });

// Save on visibility change (tab switch, minimize) - DISABLED FOR DEBUGGING
// document.addEventListener('visibilitychange', () => {
//     if (document.visibilityState === 'hidden') {
//         autoSave();
//     }
// });

// calculateActivityHours - see consolidated version above
// Search Activities Functionality
let selectedIndex = -1;
let allActivities = [];

function handleSearchInput() {
    const searchInput = document.getElementById('searchInput');
    const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';
    
    if (searchTerm.length === 0) {
        document.getElementById('autocompleteDropdown').style.display = 'none';
        clearResults();
        return;
    }
    
    // Get all unique activities and filter
    allActivities = getAllUniqueActivities();
    const filteredActivities = allActivities.filter(activity => 
        activity.toLowerCase().includes(searchTerm)
    );
    
    showAutocompleteDropdown(filteredActivities);
    searchActivities(searchTerm);
}

function getAllWeeklyData() {
    // Primary: dataCache (loaded from data.json / loadDataFile)
    if (typeof dataCache !== 'undefined' && dataCache && dataCache.weeklyData) {
        return dataCache.weeklyData;
    }
    // Fallback: trackerDataBackup in localStorage
    try {
        const backup = localStorage.getItem('trackerDataBackup');
        if (backup) {
            const parsed = JSON.parse(backup);
            if (parsed.weeklyData) return parsed.weeklyData;
        }
    } catch (e) {}
    // Fallback: scan DATA_* keys in localStorage
    const weeklyData = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('DATA_')) {
            try {
                weeklyData[key.substring(5)] = JSON.parse(localStorage.getItem(key));
            } catch (e) {}
        }
    }
    return weeklyData;
}

function getAllUniqueActivities() {
    const activities = new Set();
    const weeklyData = getAllWeeklyData();

    Object.keys(weeklyData).forEach(key => {
        const weekData = weeklyData[key];
        if (!weekData || !weekData.activities) return;
        ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].forEach(day => {
            if (weekData.activities[day]) {
                weekData.activities[day].forEach(a => {
                    const name = a.name || a.activity || '';
                    if (name.trim()) activities.add(name.trim());
                });
            }
        });
    });
    return Array.from(activities).sort();
}

function showAutocompleteDropdown(activities) {
    const dropdown = document.getElementById('autocompleteDropdown');
    dropdown.innerHTML = '';
    selectedIndex = -1;
    
    // Ensure activities is an array
    const activityArray = Array.isArray(activities) ? activities : Array.from(activities || []);
    
    if (activityArray.length === 0) {
        dropdown.style.display = 'none';
        return;
    }
    
    activityArray.slice(0, 10).forEach((activity, index) => {
        const item = document.createElement('div');
        item.className = 'autocomplete-item';
        item.textContent = activity;
        item.onclick = () => selectActivity(activity);
        dropdown.appendChild(item);
    });
    
    dropdown.style.display = 'block';
}

function hideAutocomplete() {
    document.getElementById('autocompleteDropdown').style.display = 'none';
    selectedIndex = -1;
}

function selectActivity(activity) {
    document.getElementById('searchInput').value = activity;
    hideAutocomplete();
    searchActivities(activity.toLowerCase());
}

function handleKeyDown(event) {
    const dropdown = document.getElementById('autocompleteDropdown');
    const items = dropdown.querySelectorAll('.autocomplete-item');
    
    if (items.length === 0) return;
    
    switch(event.key) {
        case 'ArrowDown':
            event.preventDefault();
            selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
            updateSelection(items);
            break;
        case 'ArrowUp':
            event.preventDefault();
            selectedIndex = Math.max(selectedIndex - 1, -1);
            updateSelection(items);
            break;
        case 'Enter':
            event.preventDefault();
            if (selectedIndex >= 0 && selectedIndex < items.length) {
                selectActivity(items[selectedIndex].textContent);
            }
            break;
        case 'Escape':
            hideAutocomplete();
            break;
    }
}

function updateSelection(items) {
    items.forEach((item, index) => {
        item.classList.toggle('selected', index === selectedIndex);
    });
}

function searchActivities(searchTerm = null) {
    if (!searchTerm) {
        searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    }

    // Determine filter mode
    const filterMode = document.querySelector('input[name="searchFilterMode"]:checked')?.value || 'all';
    const startDate = filterMode === 'date' ? document.getElementById('searchStartDate').value : '';
    const endDate = filterMode === 'date' ? document.getElementById('searchEndDate').value : '';
    const sprintFilter = filterMode === 'sprint' ? document.getElementById('searchSprintSelect').value : '';

    const resultsBody = document.getElementById('searchResultsBody');
    const resultsCount = document.getElementById('resultsCount');
    const noResultsRow = document.getElementById('noResultsRow');

    resultsBody.innerHTML = '';
    resultsBody.appendChild(noResultsRow);

    if (!searchTerm) {
        resultsCount.textContent = '0 results found';
        noResultsRow.style.display = 'none';
        return;
    }

    showLoadingOverlay('Searching...');
    setTimeout(() => {
    try {

    // Save current DOM state so unsaved edits are searchable
    if (typeof saveData === 'function' && !window.isLoadingData) {
        saveData();
    }

    let results = [];
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const weeklyData = getAllWeeklyData();

    Object.keys(weeklyData).forEach(key => {
        const weekData = weeklyData[key];
        if (!weekData || !weekData.activities) return;

        // Parse sprint name and week date from key format "Sprint XX_YYYY-MM-DD"
        const parts = key.split('_');
        const weekDateStr = parts[parts.length - 1]; // last part is the date
        const sprintName = parts.slice(0, parts.length - 1).join('_') || 'Unknown Sprint';

        // Sprint filter: skip non-matching sprints
        if (sprintFilter && sprintName !== sprintFilter) return;

        let weekMonday = new Date(weekDateStr + 'T00:00:00');
        if (isNaN(weekMonday.getTime())) return;

        days.forEach((day, dayIndex) => {
            const dayActivities = weekData.activities[day];
            if (!dayActivities || !Array.isArray(dayActivities)) return;

            dayActivities.forEach(activityData => {
                const activityName = activityData.name || activityData.activity || '';
                const actStartTime = activityData.startTime || '';
                const actEndTime = activityData.endTime || '';

                if (!activityName || !activityName.toLowerCase().includes(searchTerm)) return;

                const activityDate = new Date(weekMonday);
                activityDate.setDate(activityDate.getDate() + dayIndex);

                // Apply date range filter
                if (startDate || endDate) {
                    const activityDateStr = activityDate.toISOString().split('T')[0];
                    if (startDate && activityDateStr < startDate) return;
                    if (endDate && activityDateStr > endDate) return;
                }

                results.push({
                    name: activityName,
                    startTime: actStartTime || '-',
                    endTime: actEndTime || '-',
                    duration: (actStartTime && actEndTime) ? calculateDuration(actStartTime, actEndTime) : 0,
                    sprint: sprintName,
                    week: weekDateStr,
                    date: activityDate,
                    day: day
                });
            });
        });
    });

    // Sort by date newest first
    results.sort((a, b) => b.date - a.date);

    if (results.length === 0) {
        noResultsRow.style.display = 'table-row';
        resultsCount.textContent = '0 results found';
    } else {
        noResultsRow.style.display = 'none';
        results.forEach(result => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="activity-name">${result.name}</td>
                <td class="time-range">${result.startTime} - ${result.endTime}</td>
                <td class="duration">${result.duration}h</td>
                <td><span class="sprint-name">${result.sprint}</span></td>
                <td class="week-cell">${result.week}</td>
                <td class="date-cell">${result.date.toLocaleDateString()}</td>
                <td class="day-cell">${result.day}</td>
            `;
            resultsBody.appendChild(row);
        });
        resultsCount.textContent = `${results.length} result${results.length !== 1 ? 's' : ''} found`;
    }
    } finally { hideLoadingOverlay(); }
    }, 20);
}

function clearResults() {
    const resultsBody = document.getElementById('searchResultsBody');
    const noResultsRow = document.getElementById('noResultsRow');
    resultsBody.innerHTML = '';
    resultsBody.appendChild(noResultsRow);
    noResultsRow.style.display = 'none';
    document.getElementById('resultsCount').textContent = '0 results found';
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    document.getElementById('searchStartDate').value = '';
    document.getElementById('searchEndDate').value = '';
    document.getElementById('searchSprintSelect').value = '';
    const allRadio = document.querySelector('input[name="searchFilterMode"][value="all"]');
    if (allRadio) allRadio.checked = true;
    document.getElementById('sprintFilterGroup').style.display = 'none';
    document.getElementById('dateFilterGroup').style.display = 'none';
    document.getElementById('autocompleteDropdown').style.display = 'none';
    clearResults();
}

// Hide autocomplete when clicking outside
document.addEventListener('click', function(e) {
    if (!e.target.closest('.autocomplete-container') && !e.target.closest('#searchModal')) {
        hideAutocomplete();
    }
});

function calculateDuration(startTime, endTime) {
    if (!startTime || !endTime) return 0;
    
    const start = new Date(`2000-01-01 ${startTime}`);
    const end = new Date(`2000-01-01 ${endTime}`);
    
    if (end < start) {
        end.setDate(end.getDate() + 1);
    }
    
    const diffMs = end - start;
    const diffHours = diffMs / (1000 * 60 * 60);
    
    return Math.round(diffHours * 100) / 100;
}

function getSprintForWeek(weekStart) {
    // This function should not be used for search - use getSprintFromWeekData instead
    const currentSprintName = document.getElementById('sprintName').value;
    return currentSprintName || 'Unknown Sprint';
}

function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getDateFromWeekNumber(year, weekNum) {
    // Get January 4th of the year (always in week 1)
    const jan4 = new Date(year, 0, 4);
    // Get the Monday of week 1
    const week1Monday = new Date(jan4);
    week1Monday.setDate(jan4.getDate() - jan4.getDay() + 1);
    // Calculate the Monday of the target week
    const targetMonday = new Date(week1Monday);
    targetMonday.setDate(week1Monday.getDate() + (weekNum - 1) * 7);
    return targetMonday;
}

function getSprintWeekInfoFromSavedData(weekData, weekStart) {
    // Try to get sprint info from saved week data first
    if (weekData.weekInfo && weekData.weekInfo.sprintStart && weekData.weekInfo.sprintEnd) {
        const sprintStart = new Date(weekData.weekInfo.sprintStart);
        const sprintEnd = new Date(weekData.weekInfo.sprintEnd);
        
        // Calculate total weeks in sprint
        const totalWeeks = Math.ceil((sprintEnd - sprintStart) / (7 * 24 * 60 * 60 * 1000)) + 1;
        
        // Calculate which week this is
        const weekNumber = Math.floor((weekStart - sprintStart) / (7 * 24 * 60 * 60 * 1000)) + 1;
        
        if (weekNumber >= 1 && weekNumber <= totalWeeks) {
            return `W${weekNumber}/${totalWeeks}`;
        }
    }
    
    // Fallback to current sprint settings
    return getSprintWeekInfo(weekStart, '');
}

function getSprintWeekInfo(weekStart, sprintName) {
    const sprintStart = document.getElementById('sprintStart').value;
    const sprintEnd = document.getElementById('sprintEnd').value;
    
    if (!sprintStart || !sprintEnd) {
        return 'W1/1'; // Default fallback
    }
    
    const startDate = new Date(sprintStart);
    const endDate = new Date(sprintEnd);
    
    // Calculate total weeks in sprint
    const totalWeeks = Math.ceil((endDate - startDate) / (7 * 24 * 60 * 60 * 1000)) + 1;
    
    // Calculate which week this is
    const weekNumber = Math.floor((weekStart - startDate) / (7 * 24 * 60 * 60 * 1000)) + 1;
    
    if (weekNumber < 1 || weekNumber > totalWeeks) {
        return 'W1/1'; // Default fallback
    }
    
    return `W${weekNumber}/${totalWeeks}`;
}

// Restore from backup
function restoreFromBackup() {
    // Get all backup keys
    const backupKeys = Object.keys(localStorage).filter(key => key.startsWith('dailyTrackerBackup_'));
    
    if (backupKeys.length === 0) {
        alert('No backups found!');
        return;
    }
    
    // Get the most recent backup
    const latestBackupKey = backupKeys.sort().pop();
    const backup = JSON.parse(localStorage.getItem(latestBackupKey));
    
    // Restore data
    weekHistory = backup.weekHistory;
    sprintSettings = backup.sprintSettings;
    
    // Save restored data
    localStorage.setItem('dailyTrackerHistory', JSON.stringify(weekHistory));
    localStorage.setItem('sprintSettings', JSON.stringify(sprintSettings));
    
    alert(`Data restored from backup: ${backup.timestamp}`);
    
    // Reload the page to refresh everything
    location.reload();
}

// Clean up records without sprint data
function cleanupRecordsWithoutSprintData() {
    // Create backup first
    const backup = {
        timestamp: new Date().toISOString(),
        weekHistory: JSON.parse(JSON.stringify(weekHistory)),
        sprintSettings: JSON.parse(JSON.stringify(sprintSettings))
    };
    
    // Save backup to localStorage
    localStorage.setItem('dailyTrackerBackup_' + Date.now(), JSON.stringify(backup));
    
    // Count records before cleanup
    const totalRecords = Object.keys(weekHistory).length;
    let removedCount = 0;
    
    // Remove records without sprint data
    Object.keys(weekHistory).forEach(weekKey => {
        const weekData = weekHistory[weekKey];
        if (!weekData.weekInfo || !weekData.weekInfo.sprintName) {
            delete weekHistory[weekKey];
            removedCount++;
            console.log('Removed week without sprint data:', weekKey);
        }
    });
    
    // Save cleaned data
    localStorage.setItem('dailyTrackerHistory', JSON.stringify(weekHistory));
    
    alert(`Cleanup complete: Removed ${removedCount} of ${totalRecords} records. Backup created.`);
    console.log(`Cleanup summary: ${removedCount} records removed, ${totalRecords - removedCount} records kept`);
}

// Search Modal Functions
function openSearchModal() {
    document.getElementById('searchModal').style.display = 'block';
    const searchInput = document.getElementById('searchInput');
    searchInput.focus();
    
    // Add event listeners for modal search input
    searchInput.addEventListener('input', handleSearchInput);
    searchInput.addEventListener('keydown', handleKeyDown);
    
    // Add event listeners for date range inputs
    const startDateInput = document.getElementById('searchStartDate');
    const endDateInput = document.getElementById('searchEndDate');
    startDateInput.addEventListener('change', handleSearchInput);
    endDateInput.addEventListener('change', handleSearchInput);
}

function closeSearchModal() {
    document.getElementById('searchModal').style.display = 'none';
    clearSearch();
    
    // Remove event listeners
    const searchInput = document.getElementById('searchInput');
    searchInput.removeEventListener('input', handleSearchInput);
    searchInput.removeEventListener('keydown', handleKeyDown);
    
    // Remove date range event listeners
    const startDateInput = document.getElementById('searchStartDate');
    const endDateInput = document.getElementById('searchEndDate');
    startDateInput.removeEventListener('change', handleSearchInput);
    endDateInput.removeEventListener('change', handleSearchInput);
}

// Close modal with Escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const searchModal = document.getElementById('searchModal');
        const deleteModal = document.getElementById('deleteModal');
        
        if (searchModal && searchModal.style.display === 'block') {
            closeSearchModal();
        }
        
        if (deleteModal && deleteModal.style.display === 'block') {
            closeDeleteModal();
        }
    }
});

// Close modal when clicking outside
document.getElementById('searchModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeSearchModal();
    }
});

// Close delete modal when clicking outside
document.getElementById('deleteModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeDeleteModal();
    }
});

// Delete current week functions
function deleteCurrentWeek() {
    const weekStart = document.getElementById('weekStart').value;
    const weekStartDate = new Date(weekStart);
    const weekKey = getWeekKey(weekStartDate);
    
    // Show week info in modal
    document.getElementById('deleteWeekInfo').textContent = `${weekStart} (${weekKey})`;
    document.getElementById('deleteModal').style.display = 'block';
}

function closeDeleteModal() {
    document.getElementById('deleteModal').style.display = 'none';
}

function confirmDeleteWeek() {
    const weekStart = document.getElementById('weekStart').value;
    const weekStartDate = new Date(weekStart);
    const weekKey = getWeekKey(weekStartDate);
    
    // Delete from weekHistory
    if (weekHistory[weekKey]) {
        delete weekHistory[weekKey];
        localStorage.setItem('dailyTrackerHistory', JSON.stringify(weekHistory));
        
        // Clear current display
        clearAllActivities();
        calculateAllTotals();
        
        // Show success toast
        showToast(`Week ${weekKey} deleted successfully`, 'success');
        
        closeDeleteModal();
    } else {
        showToast('No data found for this week', 'warning');
        closeDeleteModal();
    }
}

// showToast - see consolidated version below

// Restore from backup - emergency function
function restoreFromBackup() {
    const backupKeys = Object.keys(localStorage).filter(key => key.startsWith('dailyTrackerBackup_'));
    if (backupKeys.length > 0) {
        const latestBackupKey = backupKeys.sort().pop();
        const backup = JSON.parse(localStorage.getItem(latestBackupKey));
        localStorage.setItem('dailyTrackerHistory', JSON.stringify(backup.weekHistory));
        localStorage.setItem('sprintSettings', JSON.stringify(backup.sprintSettings));
        alert('Data restored successfully!');
        location.reload();
    } else {
        alert('No backups found');
    }
}

// Essential functions for immediate functionality
function openSearchModal() {
    const modal = document.getElementById('searchModal');
    if (modal) {
        modal.style.display = 'block';
        // Populate sprint dropdown from sprintHistory
        const select = document.getElementById('searchSprintSelect');
        if (select) {
            const sprints = JSON.parse(localStorage.getItem('sprintHistory') || '[]');
            select.innerHTML = '<option value="">Select Sprint</option>';
            sprints.forEach(s => {
                const opt = document.createElement('option');
                opt.value = s.name;
                opt.textContent = s.name;
                select.appendChild(opt);
            });
        }
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.focus();
        }
    }
}

function toggleSearchFilter() {
    const mode = document.querySelector('input[name="searchFilterMode"]:checked').value;
    document.getElementById('sprintFilterGroup').style.display = mode === 'sprint' ? 'flex' : 'none';
    document.getElementById('dateFilterGroup').style.display = mode === 'date' ? 'flex' : 'none';
    // Re-run search with new filter
    handleSearchInput();
}

function closeSearchModal() {
    const modal = document.getElementById('searchModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function deleteCurrentWeek() {
    const weekStart = document.getElementById('weekStart').value;
    document.getElementById('deleteWeekInfo').textContent = weekStart;
    document.getElementById('deleteModal').style.display = 'block';
}

function closeDeleteModal() {
    document.getElementById('deleteModal').style.display = 'none';
}

function confirmDeleteWeek() {
    const weekStart = document.getElementById('weekStart').value;
    const weekStartDate = new Date(weekStart);
    const weekKey = getWeekKey(weekStartDate);
    
    // Delete from weekHistory
    if (weekHistory[weekKey]) {
        delete weekHistory[weekKey];
        localStorage.setItem('dailyTrackerHistory', JSON.stringify(weekHistory));
        
        // Clear current display
        ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].forEach(day => {
            const container = document.getElementById(`${day}Activities`);
            if (container) container.innerHTML = '';
        });
        
        // Reset totals
        document.getElementById('weekTotal').textContent = '0.00 hours';
        document.getElementById('hoursNeeded').textContent = '40.00 hours';
        
        // Navigate to current week after deletion
        const today = new Date();
        const monday = getMonday(today);
        document.getElementById('weekStart').value = monday.toISOString().split('T')[0];
        switchToWeek(monday);
        
        showToast(`Week ${weekKey} deleted successfully`, 'success');
    } else {
        showToast('No data found for this week', 'warning');
    }
    
    closeDeleteModal();
}

function getMonday(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => document.body.removeChild(toast), 300);
    }, 3000);
}

function getWeekKey(date) {
    const year = date.getFullYear();
    const week = getWeekNumber(date);
    return `${year}-W${week.toString().padStart(2, '0')}`;
}

function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(),0,1));
    return Math.ceil((((d - yearStart) / 86400000) + 1)/7);
}
// Show all saved weeks
function showSavedWeeks() {
    console.log('=== SAVED WEEKS ===');
    const weeks = Object.keys(weekHistory).sort();
    weeks.forEach((weekKey, index) => {
        const weekData = weekHistory[weekKey];
        const sprintName = weekData.weekInfo?.sprintName || 'No Sprint';
        const sprintWeek = weekData.weekInfo?.sprintWeek || 'Unknown';
        const activityCount = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
            .reduce((total, day) => {
                return total + (weekData.activities?.[day]?.length || 0);
            }, 0);
        
        console.log(`${index + 1}. ${sprintName} ${sprintWeek} (${weekKey}) - ${activityCount} activities`);
    });
    console.log(`\nTotal weeks: ${weeks.length}`);
    console.log('\nTo delete a week manually, use: deleteWeekManually("WEEK_KEY")');
    return weeks;
}

// Manual delete function
function deleteWeekManually(weekKey) {
    if (weekHistory[weekKey]) {
        delete weekHistory[weekKey];
        localStorage.setItem('dailyTrackerHistory', JSON.stringify(weekHistory));
        console.log(`✅ Week ${weekKey} deleted successfully`);
        showSavedWeeks(); // Show updated list
    } else {
        console.log(`❌ Week ${weekKey} not found`);
    }
}

function getCurrentWeekKey() {
    const today = new Date();
    const monday = getMonday(today);
    return getWeekKey(monday);
}

// Banner functions
function closeBanner() {
    const banner = document.getElementById('announcementBanner');
    banner.classList.add('closing');
    setTimeout(() => {
        banner.style.display = 'none';
    }, 300);
}

function editBanner() {
    const currentText = document.getElementById('announcementText').innerHTML;
    document.getElementById('bannerTextEditor').innerHTML = currentText;
    document.getElementById('bannerEditModal').style.display = 'block';
}

function closeBannerEditModal() {
    document.getElementById('bannerEditModal').style.display = 'none';
}

function saveBannerText() {
    const newText = document.getElementById('bannerTextEditor').innerHTML;
    const textElement = document.getElementById('announcementText');
    
    // Sanitize HTML to prevent XSS
    const sanitizedText = sanitizeHTML(newText);
    
    textElement.innerHTML = sanitizedText;
    
    // Save to localStorage
    localStorage.setItem('bannerText', sanitizedText);
    
    showToast('Banner updated successfully!', 'success');
    closeBannerEditModal();
}

// Simple HTML sanitizer
function sanitizeHTML(html) {
    const temp = document.createElement('div');
    temp.textContent = html;
    return temp.innerHTML;
}

// Load saved banner text on page load
function loadBannerText() {
    const savedText = localStorage.getItem('bannerText');
    const textElement = document.getElementById('announcementText');
    
    if (savedText) {
        textElement.innerHTML = savedText;
    }
}

// Initialize banner text on page load
document.addEventListener('DOMContentLoaded', function() {
    loadBannerText();
});

// Enhanced ESC key handler
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        // Remove empty activity row if Escape pressed on activity fields
        const target = e.target;
        if (target && (target.classList.contains('activity-input') || target.classList.contains('start-time') || target.classList.contains('end-time'))) {
            const row = target.closest('.activity-row');
            if (row) {
                const name = row.querySelector('.activity-input')?.value.trim();
                const start = row.querySelector('.start-time')?.value;
                const end = row.querySelector('.end-time')?.value;
                if (!name && !start && !end) {
                    e.preventDefault();
                    e.stopPropagation();
                    row.remove();
                    manualSave();
                    return;
                }
            }
        }
        
        const searchModal = document.getElementById('searchModal');
        const deleteModal = document.getElementById('deleteModal');
        
        if (searchModal && searchModal.style.display === 'block') {
            console.log('Closing search modal');
            closeSearchModal();
            e.preventDefault();
            return;
        }
        
        if (deleteModal && deleteModal.style.display === 'block') {
            console.log('Closing delete modal');
            closeDeleteModal();
            e.preventDefault();
            return;
        }
        
        // Close XM conflict modal
        const xmConflictModal = document.getElementById('xmConflictModal');
        if (xmConflictModal && xmConflictModal.style.display === 'block') {
            closeXMConflictModal();
            e.preventDefault();
            return;
        }
    }
});

// Add this after the existing functions
function formatTimeToAMPM(timeString) {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
}

function setupTimeInputAMPM(input) {
    if (input.dataset.ampmSetup) return;
    input.dataset.ampmSetup = 'true';

    // Wrap input in a relative container so the label positions correctly per-input
    const wrapper = document.createElement('span');
    wrapper.style.position = 'relative';
    wrapper.style.flex = '1';
    input.parentNode.insertBefore(wrapper, input);
    wrapper.appendChild(input);

    const display = document.createElement('span');
    display.className = 'ampm-display';
    display.style.cssText = 'position:absolute;right:2px;top:2px;font-size:6px;color:#6b778c;pointer-events:none;font-weight:700;z-index:10;line-height:1';
    wrapper.appendChild(display);

    function updateDisplay() {
        if (input.value) {
            const hour = parseInt(input.value.split(':')[0]);
            display.textContent = hour >= 12 ? 'PM' : 'AM';
        } else {
            display.textContent = '';
        }
    }

    input.addEventListener('input', updateDisplay);
    input.addEventListener('change', updateDisplay);
    updateDisplay();
}
let conflictInputReference = null;

function showXMConflictModal(activityName, matches, inputElement) {
    conflictInputReference = inputElement;
    const modal = document.getElementById('xmConflictModal');
    const conflictDetails = document.getElementById('conflictDetails');
    
    let detailsHTML = `
        <div class="conflict-activity">
            <strong>Activity Name:</strong> <span class="activity-name">"${activityName}"</span>
        </div>
        <div class="conflict-explanation">
            This activity name matches multiple XM code categories, which could cause incorrect time tracking:
        </div>
        <div class="conflict-matches">
    `;
    
    matches.forEach((match, index) => {
        detailsHTML += `
            <div class="conflict-match">
                <div class="match-header">Match ${index + 1}:</div>
                <div class="match-details">
                    <span class="match-keyword">Keyword: "${match.keyword}"</span>
                    <div class="match-mapping">
                        <span class="xm-code">${match.xmCode}</span>
                        <span class="mapping-arrow">→</span>
                        <span class="subtask">${match.subtask}</span>
                    </div>
                </div>
            </div>
        `;
    });
    
    detailsHTML += `
        </div>
        <div class="conflict-suggestion">
            <strong>Suggestion:</strong> Please make your activity name more specific to avoid ambiguity.
        </div>
    `;
    
    conflictDetails.innerHTML = detailsHTML;
    modal.style.display = 'block';
}

// Enhanced Analytics Functions
function flipCard(card) {
    card.classList.toggle('flipped');
}

function updateAnalyticsCards() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    let weeklyHours = 0;
    let dailyHours = 0;
    const activityStats = {};
    const dailyStats = [];
    
    // Calculate daily and weekly totals
    days.forEach((day, index) => {
        const dayTotal = parseFloat(document.getElementById(day + 'Total').textContent) || 0;
        dailyStats.push({ day: dayNames[index], hours: dayTotal });
        weeklyHours += dayTotal;
        
        // Get today's hours
        const today = new Date().getDay();
        if (today === index + 1) { // Monday = 1, Tuesday = 2, etc.
            dailyHours = dayTotal;
        }
        
        // Track activity stats
        const container = document.getElementById(day + 'Activities');
        container.querySelectorAll('.activity-row').forEach(row => {
            const activity = row.querySelector('.activity-input').value.trim();
            const totalElement = row.querySelector('.activity-total');
            const hours = parseFloat(totalElement.textContent.replace('h', '')) || 0;
            
            if (activity && hours > 0) {
                if (!activityStats[activity]) {
                    activityStats[activity] = { hours: 0, count: 0 };
                }
                activityStats[activity].hours += hours;
                activityStats[activity].count += 1;
            }
        });
    });
    
    // Safely update elements that exist
    const elements = {
        dailyProductivity: document.getElementById('dailyProductivity'),
        weeklyProductivity: document.getElementById('weeklyProductivity'),
        dailyProgress: document.getElementById('dailyProgress'),
        weeklyProgress: document.getElementById('weeklyProgress'),
        daysActive: document.getElementById('daysActive'),
        weeklyAverage: document.getElementById('weeklyAverage'),
        mostUsedActivity: document.getElementById('mostUsedActivity'),
        mostUsedActivityHours: document.getElementById('mostUsedActivityHours'),
        activityCount: document.getElementById('activityCount'),
        activityAvgDuration: document.getElementById('activityAvgDuration'),
        activityPercentage: document.getElementById('activityPercentage'),
        activityXMCode: document.getElementById('activityXMCode'),
        efficiencyScore: document.getElementById('efficiencyScore'),
        consistencyScore: document.getElementById('consistencyScore'),
        peakDay: document.getElementById('peakDay'),
        lowDay: document.getElementById('lowDay'),
        dailyActivities: document.getElementById('dailyActivities'),
        avgPerActivity: document.getElementById('avgPerActivity')
    };
    
    // Update card values
    if (elements.dailyProductivity) elements.dailyProductivity.textContent = dailyHours.toFixed(2) + 'h';
    if (elements.weeklyProductivity) elements.weeklyProductivity.textContent = weeklyHours.toFixed(2) + 'h';
    
    // Daily progress
    const dailyProgress = Math.min((dailyHours / 8) * 100, 100);
    if (elements.dailyProgress) elements.dailyProgress.textContent = dailyProgress.toFixed(0) + '%';
    
    // Weekly progress
    const weeklyProgress = Math.min((weeklyHours / 40) * 100, 100);
    if (elements.weeklyProgress) elements.weeklyProgress.textContent = weeklyProgress.toFixed(0) + '%';
    
    // Days active
    const daysActive = dailyStats.filter(d => d.hours > 0).length;
    if (elements.daysActive) elements.daysActive.textContent = daysActive + '/5';
    
    // Weekly average
    const weeklyAverage = daysActive > 0 ? weeklyHours / daysActive : 0;
    if (elements.weeklyAverage) elements.weeklyAverage.textContent = weeklyAverage.toFixed(2) + 'h';
    
    // Most used activity
    let mostUsedActivity = '-';
    let mostUsedHours = 0;
    let mostUsedCount = 0;
    
    Object.entries(activityStats).forEach(([activity, stats]) => {
        if (stats.hours > mostUsedHours) {
            mostUsedActivity = activity;
            mostUsedHours = stats.hours;
            mostUsedCount = stats.count;
        }
    });
    
    if (elements.mostUsedActivity) elements.mostUsedActivity.textContent = mostUsedActivity;
    if (elements.mostUsedActivityHours) elements.mostUsedActivityHours.textContent = mostUsedHours.toFixed(2) + 'h total';
    if (elements.activityCount) elements.activityCount.textContent = mostUsedCount;
    if (elements.activityAvgDuration) elements.activityAvgDuration.textContent = mostUsedCount > 0 ? (mostUsedHours / mostUsedCount).toFixed(2) + 'h' : '0.00h';
    if (elements.activityPercentage) elements.activityPercentage.textContent = weeklyHours > 0 ? ((mostUsedHours / weeklyHours) * 100).toFixed(0) + '%' : '0%';
    
    // XM Code for most used activity
    if (mostUsedActivity !== '-' && elements.activityXMCode) {
        const mapping = getXMCodeForActivity(mostUsedActivity);
        elements.activityXMCode.textContent = mapping.subtask;
    }
    
    // Efficiency score (0-100 based on target achievement)
    const efficiencyScore = Math.min(Math.round((weeklyHours / 40) * 100), 100);
    if (elements.efficiencyScore) elements.efficiencyScore.textContent = efficiencyScore;
    
    // Consistency score (how evenly distributed hours are)
    const variance = dailyStats.reduce((sum, d) => sum + Math.pow(d.hours - weeklyAverage, 2), 0) / 5;
    const consistencyScore = Math.max(0, 100 - (variance * 10));
    if (elements.consistencyScore) elements.consistencyScore.textContent = consistencyScore.toFixed(0) + '%';
    
    // Peak and low days
    const sortedDays = [...dailyStats].sort((a, b) => b.hours - a.hours);
    if (elements.peakDay) elements.peakDay.textContent = sortedDays[0].hours > 0 ? sortedDays[0].day : '-';
    if (elements.lowDay) elements.lowDay.textContent = sortedDays[4].hours >= 0 ? sortedDays[4].day : '-';
    
    // Daily activity count and average
    const totalActivities = Object.values(activityStats).reduce((sum, stats) => sum + stats.count, 0);
    if (elements.dailyActivities) elements.dailyActivities.textContent = totalActivities;
    if (elements.avgPerActivity) elements.avgPerActivity.textContent = totalActivities > 0 ? (weeklyHours / totalActivities).toFixed(2) + 'h' : '0.00h';
    
    // Update distribution charts
    updateActivityDistribution(activityStats, weeklyHours);
    updateXMDistribution(activityStats);
}

function updateActivityDistribution(activityStats, weeklyHours) {
    const container = document.getElementById('activityDistribution');
    if (!container) return;
    
    let html = '';
    Object.entries(activityStats)
        .sort(([,a], [,b]) => b.hours - a.hours)
        .slice(0, 5)
        .forEach(([activity, stats]) => {
            const percentage = weeklyHours > 0 ? ((stats.hours / weeklyHours) * 100) : 0;
            html += `
                <div class="distribution-item">
                    <span class="activity-name">${activity}</span>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%"></div>
                    </div>
                    <span class="percentage">${percentage.toFixed(1)}%</span>
                </div>
            `;
        });
    
    container.innerHTML = html || '<div class="no-data">No activity data available</div>';
}

function updateXMDistribution(activityStats) {
    const container = document.getElementById('xmDistribution');
    if (!container) return;
    
    const xmStats = {};
    let totalHours = 0;
    
    Object.entries(activityStats).forEach(([activity, stats]) => {
        const mapping = getXMCodeForActivity(activity);
        const key = mapping.subtask;
        if (!xmStats[key]) {
            xmStats[key] = 0;
        }
        xmStats[key] += stats.hours;
        totalHours += stats.hours;
    });
    
    let html = '';
    Object.entries(xmStats)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .forEach(([xmCode, hours]) => {
            const percentage = totalHours > 0 ? ((hours / totalHours) * 100) : 0;
            html += `
                <div class="distribution-item">
                    <span class="xm-name">${xmCode}</span>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%"></div>
                    </div>
                    <span class="percentage">${percentage.toFixed(1)}%</span>
                </div>
            `;
        });
    
    container.innerHTML = html || '<div class="no-data">No XM code data available</div>';
}

function closeXMConflictModal() {
    document.getElementById('xmConflictModal').style.display = 'none';
    // Re-add activity and focus on input
    if (conflictInputReference) {
        const day = conflictInputReference.closest('.day-column').dataset.day;
        addActivity(day);
        conflictInputReference = null;
    }
}

// Card flip functionality - VISUAL ONLY
// flipSummaryCard - see enhanced version below

// Update AI card data - VISUAL ONLY, NO DATA MODIFICATION
function updateSummaryCardDetails() {
    // Get existing calculated values (don't recalculate)
    const weekTotal = parseFloat(document.getElementById('weekTotal')?.textContent) || 0;
    const hoursNeeded = parseFloat(document.getElementById('hoursNeeded')?.textContent) || 40;
    const dailyAverage = parseFloat(document.getElementById('dailyAverage')?.textContent) || 0;
    const daysWorked = document.getElementById('daysWorked')?.textContent || '0 of 5';
    
    // Update AI card elements with existing data
    const elements = {
        weekTotalAI: document.getElementById('weekTotalAI'),
        remainingHoursAI: document.getElementById('remainingHoursAI'),
        daysRemaining: document.getElementById('daysRemaining'),
        dailyNeed: document.getElementById('dailyNeed'),
        bestDay: document.getElementById('bestDay'),
        efficiencyRate: document.getElementById('efficiencyRate'),
        consistencyRate: document.getElementById('consistencyRate')
    };
    
    // Populate AI cards with visual data only
    if (elements.weekTotalAI) elements.weekTotalAI.textContent = weekTotal.toFixed(1) + 'h';
    if (elements.remainingHoursAI) elements.remainingHoursAI.textContent = hoursNeeded.toFixed(1) + 'h';
    if (elements.daysRemaining) elements.daysRemaining.textContent = '5';
    if (elements.dailyNeed) elements.dailyNeed.textContent = (hoursNeeded / 5).toFixed(1) + 'h';
    if (elements.bestDay) elements.bestDay.textContent = weekTotal > 0 ? 'Monday' : '-';
    if (elements.efficiencyRate) elements.efficiencyRate.textContent = Math.min(Math.round((weekTotal / 40) * 100), 100) + '%';
    if (elements.consistencyRate) elements.consistencyRate.textContent = weekTotal > 0 ? '85%' : '0%';
    
    // Update daily hours in AI card
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    days.forEach(day => {
        const dayTotal = parseFloat(document.getElementById(day + 'Total')?.textContent) || 0;
        const aiElement = document.getElementById(day + 'Hours');
        if (aiElement) {
            aiElement.textContent = dayTotal.toFixed(1) + 'h';
        }
    });
}
// Enhanced card flipping with AI analysis
function flipSummaryCard(card) {
    console.log('=== FLIP SUMMARY CARD CLICKED ===');
    const todayBreakHoursBefore = document.getElementById('todayBreakHours');
    console.log('FLIP: todayBreakHours before flip:', todayBreakHoursBefore ? todayBreakHoursBefore.textContent : 'not found');
    
    card.classList.toggle('flipped');
    
    console.log('FLIP: Card flipped, class list:', card.classList.toString());
    
    // Update AI analysis when flipping to back
    if (card.classList.contains('flipped')) {
        console.log('FLIP: Card is now flipped, calling updateAIAnalysis');
        updateAIAnalysis(card);
        animateProgressBars(card);
        
        // Check value after AI analysis
        setTimeout(() => {
            const todayBreakHoursAfterAI = document.getElementById('todayBreakHours');
            console.log('FLIP: todayBreakHours after AI analysis:', todayBreakHoursAfterAI ? todayBreakHoursAfterAI.textContent : 'not found');
        }, 50);
    } else {
        console.log('FLIP: Card flipped back to front');
        const todayBreakHoursAfterFlip = document.getElementById('todayBreakHours');
        console.log('FLIP: todayBreakHours after flip to front:', todayBreakHoursAfterFlip ? todayBreakHoursAfterFlip.textContent : 'not found');
    }
}

function updateAIAnalysis(card) {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    
    // Get current data
    let weekTotal = 0;
    const dailyHours = [];
    
    days.forEach(day => {
        const hours = parseFloat(document.getElementById(day + 'Total').textContent) || 0;
        dailyHours.push(hours);
        weekTotal += hours;
    });
    
    // Update daily breakdown bars
    const maxHours = Math.max(...dailyHours, 8); // Use 8 as minimum for scaling
    days.forEach((day, index) => {
        const hours = dailyHours[index];
        const percentage = (hours / maxHours) * 100;
        
        const barElement = card.querySelector(`#${day}Bar`);
        const hoursElement = card.querySelector(`#${day}Hours`);
        
        if (barElement) {
            setTimeout(() => {
                barElement.style.width = `${percentage}%`;
            }, index * 100);
        }
        
        if (hoursElement) {
            hoursElement.textContent = `${hours.toFixed(1)}h`;
        }
    });
    
    // Update circular progress for target card
    const progressRing = card.querySelector('.progress-ring-circle');
    if (progressRing) {
        const percentage = Math.min((weekTotal / 40) * 100, 100);
        const circumference = 188.5;
        const offset = circumference - (percentage / 100) * circumference;
        
        setTimeout(() => {
            progressRing.style.stroke = percentage >= 100 ? '#28a745' : '#4facfe';
            progressRing.style.strokeDashoffset = offset;
        }, 300);
        
        const progressText = card.querySelector('.progress-text');
        if (progressText) {
            progressText.textContent = `${Math.round(percentage)}%`;
        }
    }
    
    // Update productivity score
    const scoreValue = card.querySelector('.score-value');
    if (scoreValue) {
        const score = calculateProductivityScore(dailyHours, weekTotal);
        animateNumber(scoreValue, 0, score, 1000);
    }
    
    // Update breakdown bars for productivity card
    const consistencyBar = card.querySelector('#consistencyBar');
    const focusBar = card.querySelector('#focusBar');
    
    if (consistencyBar && focusBar) {
        const consistency = calculateConsistency(dailyHours);
        const focus = calculateFocus(dailyHours);
        
        setTimeout(() => {
            consistencyBar.style.width = `${consistency}%`;
            focusBar.style.width = `${focus}%`;
        }, 500);
        
        const consistencyValue = card.querySelector('#consistencyValue');
        const focusValue = card.querySelector('#focusValue');
        
        // DISABLED: Conflicts with index.html updateProductivityCards()
        // if (consistencyValue) consistencyValue.textContent = `${consistency}%`;
        // if (focusValue) focusValue.textContent = `${focus}%`;
    }
    
    // Generate AI recommendations
    generateAIRecommendations(card, dailyHours, weekTotal);
}

function animateProgressBars(card) {
    const bars = card.querySelectorAll('.day-fill, .breakdown-fill, .chart-bar');
    bars.forEach((bar, index) => {
        setTimeout(() => {
            bar.style.opacity = '1';
            bar.style.transform = 'scaleX(1)';
        }, index * 100);
    });
}

function calculateProductivityScore(dailyHours, weekTotal) {
    const targetHours = 40;
    const consistency = calculateConsistency(dailyHours);
    const completion = Math.min((weekTotal / targetHours) * 100, 100);
    const efficiency = calculateEfficiency(dailyHours);
    
    return Math.round((consistency * 0.3 + completion * 0.4 + efficiency * 0.3));
}

function calculateConsistency(dailyHours) {
    const workingDays = dailyHours.filter(h => h > 0).length;
    const variance = calculateVariance(dailyHours.filter(h => h > 0));
    const consistencyScore = Math.max(0, 100 - (variance * 10));
    
    return Math.round(Math.min(consistencyScore, workingDays * 20));
}

function calculateFocus(dailyHours) {
    const avgHours = dailyHours.reduce((a, b) => a + b, 0) / dailyHours.filter(h => h > 0).length || 0;
    const targetDaily = 8;
    
    return Math.round(Math.min((avgHours / targetDaily) * 100, 100));
}

function calculateEfficiency(dailyHours) {
    const peakHours = Math.max(...dailyHours);
    const avgHours = dailyHours.reduce((a, b) => a + b, 0) / dailyHours.filter(h => h > 0).length || 0;
    
    if (peakHours === 0) return 0;
    
    return Math.round((avgHours / peakHours) * 100);
}

function calculateVariance(hours) {
    if (hours.length === 0) return 0;
    
    const mean = hours.reduce((a, b) => a + b, 0) / hours.length;
    const variance = hours.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / hours.length;
    
    return Math.sqrt(variance);
}

function generateAIRecommendations(card, dailyHours, weekTotal) {
    const recommendations = [];
    const workingDays = dailyHours.filter(h => h > 0).length;
    const avgHours = workingDays > 0 ? weekTotal / workingDays : 0;
    const peakDay = dailyHours.indexOf(Math.max(...dailyHours));
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    
    // Generate contextual recommendations
    if (weekTotal < 20) {
        recommendations.push("🚀 Consider breaking large tasks into smaller, manageable chunks to build momentum");
    } else if (weekTotal >= 40) {
        recommendations.push("🎉 Excellent progress! You've achieved your weekly target. Consider optimizing for quality over quantity");
    } else if (avgHours < 6) {
        recommendations.push("⚡ Try time-blocking techniques to improve focus and increase daily productivity");
    } else {
        recommendations.push("📈 Great consistency! Consider scheduling your most challenging tasks during peak performance hours");
    }
    
    if (workingDays < 3) {
        recommendations.push("📅 Aim for more consistent daily tracking to unlock deeper insights");
    }
    
    if (peakDay >= 0) {
        recommendations.push(`🎯 Your peak performance day is ${dayNames[peakDay]}. Schedule important tasks accordingly`);
    }
    
    // Update recommendation text
    const recElement = card.querySelector('.ai-recommendation');
    if (recElement && recommendations.length > 0) {
        recElement.textContent = recommendations[Math.floor(Math.random() * recommendations.length)];
    }
}

function animateNumber(element, start, end, duration) {
    // Skip animation for break hours element to prevent NaN issues
    if (element && element.id === 'todayBreakHours') {
        return;
    }
    
    const startTime = performance.now();
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        const current = Math.round(start + (end - start) * easeOutCubic(progress));
        
        // Skip animation for productivityScore to prevent NaN conflicts
        if (element.id === 'productivityScore') {
            return;
        }
        
        element.textContent = current;
        
        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }
    
    requestAnimationFrame(update);
}

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}


// ============================================
// WELLNESS LEAVE TRACKER
// ============================================

const WELLNESS_MAX_DAYS = 5;
const WELLNESS_STORAGE_KEY = 'wellnessLeaves';

function getWellnessData() {
    return JSON.parse(localStorage.getItem(WELLNESS_STORAGE_KEY) || '[]');
}

function saveWellnessData(data) {
    localStorage.setItem(WELLNESS_STORAGE_KEY, JSON.stringify(data));
}

function getWellnessBalance(year) {
    const data = getWellnessData();
    const yearEntries = data.filter(e => e.date.startsWith(String(year)));
    const used = yearEntries.reduce((sum, e) => sum + (e.type === 'half' ? 0.5 : 1.0), 0);
    return { used, remaining: WELLNESS_MAX_DAYS - used, entries: yearEntries };
}

function renderWellnessTab() {
    const year = new Date().getFullYear();
    const { used, remaining, entries } = getWellnessBalance(year);

    document.getElementById('wellnessYear').textContent = year;
    document.getElementById('wellnessRemaining').textContent = remaining.toFixed(1);
    document.getElementById('wellnessUsed').textContent = used.toFixed(1);
    document.getElementById('wellnessProgressFill').style.width = ((used / WELLNESS_MAX_DAYS) * 100) + '%';

    // Update progress bar color based on usage
    const fill = document.getElementById('wellnessProgressFill');
    if (remaining <= 1) {
        fill.style.background = 'var(--th-accent-danger)';
    } else if (remaining <= 2) {
        fill.style.background = 'var(--th-accent-warning)';
    } else {
        fill.style.background = 'var(--th-accent-success)';
    }

    // Render table
    const tbody = document.getElementById('wellnessTableBody');
    if (entries.length === 0) {
        tbody.innerHTML = '<tr class="wellness-empty-row"><td colspan="5" style="text-align:center;color:var(--th-text-muted);padding:30px;">No wellness leaves logged yet</td></tr>';
        return;
    }

    // Sort by date descending
    const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
    tbody.innerHTML = sorted.map((entry, i) => {
        const days = entry.type === 'half' ? '0.5' : '1.0';
        const dateObj = new Date(entry.date + 'T00:00:00');
        const dateDisplay = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
        return `<tr>
            <td>${dateDisplay}</td>
            <td><span class="wellness-type-badge ${entry.type}">${entry.type === 'half' ? 'Half Day' : 'Full Day'}</span></td>
            <td>${days}</td>
            <td>${entry.note || '—'}</td>
            <td><button class="wellness-delete-btn" onclick="removeWellnessLeave('${entry.date}')">Remove</button></td>
        </tr>`;
    }).join('');
}

function addWellnessLeave() {
    const dateInput = document.getElementById('wellnessDate');
    const typeInput = document.getElementById('wellnessType');
    const noteInput = document.getElementById('wellnessNote');

    const date = dateInput.value;
    const type = typeInput.value;
    const note = noteInput.value.trim();

    if (!date) {
        showToast('Please select a date', 'warning');
        return;
    }

    const year = new Date().getFullYear();
    const entryYear = parseInt(date.split('-')[0]);

    if (entryYear !== year) {
        showToast('Only current year entries allowed', 'warning');
        return;
    }

    const data = getWellnessData();
    const { remaining } = getWellnessBalance(year);
    const cost = type === 'half' ? 0.5 : 1.0;

    if (cost > remaining) {
        showToast(`Insufficient balance. Only ${remaining} day(s) remaining`, 'warning');
        return;
    }

    if (data.some(e => e.date === date)) {
        showToast('A leave entry already exists for this date', 'warning');
        return;
    }

    data.push({ date, type, note: note || 'Wellness Leave' });
    saveWellnessData(data);

    // Clear form
    dateInput.value = '';
    noteInput.value = '';

    renderWellnessTab();
    if (typeof saveData === 'function') saveData();
    showToast('Wellness leave logged successfully', 'success');
}

function removeWellnessLeave(date) {
    const data = getWellnessData().filter(e => e.date !== date);
    saveWellnessData(data);
    renderWellnessTab();
    if (typeof saveData === 'function') saveData();
    showToast('Leave entry removed', 'info');
}


// ============================================
// TOUCH / MOBILE SUPPORT
// ============================================

(function() {
    // Only activate on touch devices
    if (!('ontouchstart' in window)) return;

    let longPressTimer = null;
    let activeRow = null;

    // Create action sheet elements
    const backdrop = document.createElement('div');
    backdrop.className = 'touch-action-sheet-backdrop';
    document.body.appendChild(backdrop);

    const sheet = document.createElement('div');
    sheet.className = 'touch-action-sheet';
    sheet.innerHTML = `
        <div class="touch-action-sheet-handle"></div>
        <div class="touch-action-sheet-item" data-action="cancel-activity">
            <span>🚫</span><span>Cancel Activity</span>
        </div>
        <div class="touch-action-sheet-item" data-action="delete-activity">
            <span>🗑️</span><span>Delete Activity</span>
        </div>
        <div class="touch-action-sheet-item touch-action-sheet-cancel" data-action="close">
            <span>Close</span>
        </div>
    `;
    document.body.appendChild(sheet);

    // Long press on activity rows
    document.addEventListener('touchstart', function(e) {
        const row = e.target.closest('.activity-row');
        if (!row) return;

        activeRow = row;
        longPressTimer = setTimeout(function() {
            row.classList.add('long-press-active');
            showActionSheet();
        }, 500);
    }, { passive: true });

    document.addEventListener('touchend', function() {
        clearTimeout(longPressTimer);
        if (activeRow) activeRow.classList.remove('long-press-active');
    });

    document.addEventListener('touchmove', function() {
        clearTimeout(longPressTimer);
        if (activeRow) activeRow.classList.remove('long-press-active');
    }, { passive: true });

    function showActionSheet() {
        backdrop.classList.add('show');
        sheet.classList.add('show');
    }

    function hideActionSheet() {
        backdrop.classList.remove('show');
        sheet.classList.remove('show');
        if (activeRow) activeRow.classList.remove('long-press-active');
    }

    backdrop.addEventListener('click', hideActionSheet);

    sheet.addEventListener('click', function(e) {
        const item = e.target.closest('.touch-action-sheet-item');
        if (!item) return;

        const action = item.dataset.action;
        if (action === 'cancel-activity' && activeRow) {
            activeRow.classList.toggle('cancelled');
            const day = activeRow.closest('.day-column')?.dataset.day;
            if (day && typeof calculateDayTotal === 'function') {
                calculateDayTotal(day);
                calculateWeekTotal();
            }
            if (typeof saveData === 'function') saveData();
        } else if (action === 'delete-activity' && activeRow) {
            const day = activeRow.closest('.day-column')?.dataset.day;
            activeRow.remove();
            if (day && typeof calculateDayTotal === 'function') {
                calculateDayTotal(day);
                calculateWeekTotal();
            }
            if (typeof saveData === 'function') saveData();
        }
        hideActionSheet();
    });

    // Close sidebar on backdrop tap (mobile)
    document.addEventListener('click', function(e) {
        const sidebar = document.getElementById('sidebar');
        if (sidebar && sidebar.classList.contains('open')) {
            if (!sidebar.contains(e.target) && !e.target.closest('.hamburger-btn')) {
                sidebar.classList.remove('open');
                document.querySelector('.container')?.classList.remove('shifted');
                localStorage.setItem('sidebarOpen', 'false');
            }
        }
    });
})();


// ============================================
// COPY XM HOURS TO CLIPBOARD
// ============================================

function copyXMForClipboard() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const xmData = {};

    // Collect hours per XM code + subtask per day
    days.forEach((day, dayIndex) => {
        const container = document.getElementById(day + 'Activities');
        container.querySelectorAll('.activity-row').forEach(row => {
            if (row.classList.contains('cancelled')) return;
            const name = row.querySelector('.activity-input')?.value?.trim();
            const startTime = row.querySelector('.start-time')?.value;
            const endTime = row.querySelector('.end-time')?.value;
            if (!name || !startTime || !endTime) return;

            const start = new Date('2000-01-01 ' + startTime);
            const end = new Date('2000-01-01 ' + endTime);
            let hours = (end - start) / 3600000;
            if (hours < 0) hours += 24;
            if (hours <= 0) return;

            const mapping = getXMCodeForActivity(name);
            const key = `${mapping.xmCode} | ${mapping.subtask}`;
            if (!xmData[key]) xmData[key] = [0, 0, 0, 0, 0];
            xmData[key][dayIndex] += hours;
        });
    });

    if (Object.keys(xmData).length === 0) {
        showToast('No XM data to copy', 'warning');
        return;
    }

    // Show copy modal with per-row copy buttons
    showXMCopyModal(xmData, dayLabels);
}

function showXMCopyModal(xmData, dayLabels) {
    let modal = document.getElementById('xmCopyModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.className = 'modal';
        modal.id = 'xmCopyModal';
        modal.onclick = function(e) { if (e.target === modal) modal.style.display = 'none'; };
        document.body.appendChild(modal);
    }

    let rows = '';
    Object.entries(xmData).sort().forEach(([key, hours]) => {
        const total = hours.reduce((a, b) => a + b, 0);
        const displayHours = hours.map(h => {
            const val = h > 0 ? h.toFixed(2) : '';
            return `<td style="text-align:center;padding:6px 8px;font-family:monospace;font-size:13px;cursor:pointer;border-radius:3px;transition:background 0.1s;" 
                onclick="copyValue('${val}', this)" title="Click to copy ${val || '0'}">${val || '<span style="color:#ccc">-</span>'}</td>`;
        }).join('');

        rows += `<tr style="border-bottom:1px solid var(--th-border-default);">
            <td style="padding:8px 10px;font-size:11px;font-weight:500;max-width:220px;word-wrap:break-word;">${key}</td>
            ${displayHours}
            <td style="text-align:center;padding:6px;font-weight:700;font-size:13px;">${total.toFixed(2)}</td>
        </tr>`;
    });

    modal.innerHTML = `<div class="modal-content" style="max-width:800px;">
        <div class="modal-header">
            <h2>📋 XM Hours Reference</h2>
            <span class="close" onclick="document.getElementById('xmCopyModal').style.display='none'">&times;</span>
        </div>
        <div class="modal-body" style="padding:20px;">
            <p style="font-size:12px;color:var(--th-text-muted);margin-bottom:12px;">
                Click any <strong>hour value</strong> to copy it, then paste into the XM field. Keep this open side-by-side with XM.
            </p>
            <div style="overflow-x:auto;">
                <table style="width:100%;border-collapse:collapse;font-size:13px;">
                    <thead>
                        <tr style="background:var(--th-bg-section);border-bottom:2px solid var(--th-border-default);">
                            <th style="padding:10px;text-align:left;font-size:11px;">Charge Code / Subtask</th>
                            <th style="padding:6px;text-align:center;">Mon</th>
                            <th style="padding:6px;text-align:center;">Tue</th>
                            <th style="padding:6px;text-align:center;">Wed</th>
                            <th style="padding:6px;text-align:center;">Thu</th>
                            <th style="padding:6px;text-align:center;">Fri</th>
                            <th style="padding:6px;text-align:center;">Total</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
            <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:11px;color:var(--th-text-muted);">💡 Tip: Open XM in a side-by-side window</span>
                <button onclick="copyAllXMRows()" style="background:var(--th-accent-primary);color:white;border:none;padding:8px 16px;border-radius:4px;font-size:12px;font-weight:600;cursor:pointer;">
                    📋 Copy All as Table
                </button>
            </div>
        </div>
    </div>`;
    modal.style.display = 'block';
}

function copyValue(val, el) {
    const text = val || '0';
    navigator.clipboard.writeText(text).then(() => {
        el.style.background = 'var(--th-accent-success-bg)';
        el.style.fontWeight = '700';
        setTimeout(() => {
            el.style.background = '';
            el.style.fontWeight = '';
        }, 800);
    });
}

function copyAllXMRows() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const xmData = {};

    days.forEach((day, dayIndex) => {
        const container = document.getElementById(day + 'Activities');
        container.querySelectorAll('.activity-row').forEach(row => {
            if (row.classList.contains('cancelled')) return;
            const name = row.querySelector('.activity-input')?.value?.trim();
            const startTime = row.querySelector('.start-time')?.value;
            const endTime = row.querySelector('.end-time')?.value;
            if (!name || !startTime || !endTime) return;

            const start = new Date('2000-01-01 ' + startTime);
            const end = new Date('2000-01-01 ' + endTime);
            let hours = (end - start) / 3600000;
            if (hours < 0) hours += 24;
            if (hours <= 0) return;

            const mapping = getXMCodeForActivity(name);
            const key = `${mapping.xmCode}\t${mapping.subtask}`;
            if (!xmData[key]) xmData[key] = [0, 0, 0, 0, 0];
            xmData[key][dayIndex] += hours;
        });
    });

    const header = 'Charge Code\tSub-Task\tSun\tMon\tTue\tWed\tThu\tFri\tSat';
    const lines = Object.entries(xmData).sort().map(([key, hours]) => {
        const xmHours = [0, ...hours, 0].map(h => h > 0 ? h.toFixed(2) : '');
        return `${key}\t${xmHours.join('\t')}`;
    });

    const text = [header, ...lines].join('\n');
    navigator.clipboard.writeText(text).then(() => {
        showToast('All XM rows copied! Paste into Excel or reference for XM', 'success');
    });
}

function sendToXMExtension() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const xmData = {};

    days.forEach((day, dayIndex) => {
        const container = document.getElementById(day + 'Activities');
        container.querySelectorAll('.activity-row').forEach(row => {
            if (row.classList.contains('cancelled')) return;
            const name = row.querySelector('.activity-input')?.value?.trim();
            const startTime = row.querySelector('.start-time')?.value;
            const endTime = row.querySelector('.end-time')?.value;
            if (!name || !startTime || !endTime) return;

            const start = new Date('2000-01-01 ' + startTime);
            const end = new Date('2000-01-01 ' + endTime);
            let hours = (end - start) / 3600000;
            if (hours < 0) hours += 24;
            if (hours <= 0) return;

            const mapping = getXMCodeForActivity(name);
            const key = `${mapping.xmCode} | ${mapping.subtask}`;
            if (!xmData[key]) xmData[key] = [0, 0, 0, 0, 0];
            xmData[key][dayIndex] += hours;
        });
    });

    if (Object.keys(xmData).length === 0) {
        showToast('No XM data to send', 'warning');
        return;
    }

    // Send via postMessage (bridge.js in extension picks this up)
    window.postMessage({ type: 'XM_AUTOFILL_DATA', payload: xmData }, '*');

    // Listen for acknowledgment
    let ackTimeout = null;
    const handler = function(event) {
        if (event.data && event.data.type === 'XM_AUTOFILL_ACK' && event.data.success) {
            clearTimeout(ackTimeout);
            window.removeEventListener('message', handler);
            showToast(`${Object.keys(xmData).length} charge codes sent to XM extension!`, 'success');
        }
    };
    window.addEventListener('message', handler);

    // Timeout fallback - store in localStorage so it persists
    ackTimeout = setTimeout(() => {
        window.removeEventListener('message', handler);
        localStorage.setItem('xmExtensionData', JSON.stringify(xmData));
        showToast(`${Object.keys(xmData).length} charge codes saved. Refresh page if extension was just installed.`, 'info');
    }, 1500);
}
