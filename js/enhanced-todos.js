// Enhanced Todos Functionality with Modern UX
// Date: 2026-01-14

// Quick Add Todo (Enter key support)
function handleTodoQuickAdd(event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        addTodoFromQuickInput();
    }
}

function addTodoFromQuickInput() {
    const input = document.getElementById('todoQuickAdd');
    const text = input.value.trim();
    
    if (!text) return;
    
    // Parse natural language (basic implementation)
    const { taskText, dueDate, priority } = parseNaturalLanguage(text);
    
    addTodoItemEnhanced(taskText, dueDate, '', false, priority);
    input.value = '';
    input.focus();
    
    updateTodosProgress();
    saveData();
}

// Parse natural language input (basic)
function parseNaturalLanguage(text) {
    let taskText = text;
    let dueDate = '';
    let priority = 'medium';
    
    // Check for "tomorrow"
    if (text.toLowerCase().includes('tomorrow')) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        dueDate = tomorrow.toISOString().split('T')[0];
        taskText = text.replace(/tomorrow/gi, '').trim();
    }
    
    // Check for "today"
    if (text.toLowerCase().includes('today')) {
        dueDate = new Date().toISOString().split('T')[0];
        taskText = text.replace(/today/gi, '').trim();
    }
    
    // Check for priority keywords
    if (text.toLowerCase().includes('urgent') || text.toLowerCase().includes('important')) {
        priority = 'high';
        taskText = taskText.replace(/urgent|important/gi, '').trim();
    }
    
    return { taskText, dueDate, priority };
}

// Enhanced Add Todo Item
function addTodoItemEnhanced(text = '', dueDate = '', notes = '', completed = false, priority = 'medium', screenshot = '', completedDate = '', completedSprint = '', completedWeek = '', createdAt = '') {
    const container = document.getElementById('todosContainer');
    const completedList = document.getElementById('todosCompletedList');
    const targetContainer = completed ? completedList : container;
    
    if (!targetContainer) return;
    
    // Set creation timestamp if not provided
    if (!createdAt) {
        createdAt = new Date().toISOString();
    }
    
    const todoItem = document.createElement('div');
    todoItem.className = `todo-item ${completed ? 'completed' : ''} ${getDueDateClass(dueDate, completed)}`;
    todoItem.dataset.createdAt = createdAt;
    
    const dueDateDisplay = dueDate ? formatDueDate(dueDate) : 'No date provided';
    const dueDateIcon = dueDate ? getDueDateIcon(dueDate, completed) : '📅';
    const completedDateDisplay = completedDate ? 
        `<div class="completed-date">✓ Completed: ${new Date(completedDate).toLocaleDateString()}${completedSprint ? ` | Sprint ${completedSprint}, Week ${completedWeek}` : ''}</div>` : '';
    
    // Parse screenshots - support both old single and new array format
    const screenshots = Array.isArray(screenshot) ? screenshot : (screenshot ? [screenshot] : []);
    const screenshotsJSON = JSON.stringify(screenshots).replace(/"/g, '&quot;');
    
    todoItem.innerHTML = `
        <div class="todo-row">
            <div class="todo-main">
                <div class="todo-checkbox-wrapper">
                    <input type="checkbox" class="todo-checkbox" ${completed ? 'checked' : ''} 
                           onchange="handleTodoComplete(this)" 
                           aria-label="Mark as complete">
                </div>
                <div class="todo-content">
                    <div class="todo-text-wrapper">
                        <input type="text" class="todo-input todo-text" value="${text}" 
                               placeholder="Enter task..." 
                               onchange="updateTodoText(this); saveData()" 
                               onblur="saveData()">
                        <span class="todo-priority ${priority}" onclick="cyclePriority(this)" title="Click to change priority">${priority}</span>
                        <input type="date" class="todo-date" value="${dueDate}" 
                               onchange="updateTodoDueDate(this); saveData()" title="Set due date">
                        <div class="todo-date-display ${dueDate ? getDueDateClass(dueDate, completed) : ''}">${dueDateIcon} ${dueDateDisplay}</div>
                    </div>
                    ${completedDateDisplay}
                </div>
                <button class="remove-btn todo-delete" onclick="removeTodoEnhanced(this)" aria-label="Delete task" title="Delete">🗑</button>
            </div>
            <div class="todo-notes">
                <textarea class="todo-textarea" placeholder="Add notes..." 
                          onchange="saveData()" onblur="saveData()">${notes}</textarea>
            </div>
        </div>
        <div class="todo-screenshots">
            ${screenshots.map((s, i) => `
                <div class="screenshot-thumb">
                    <img src="${s}" onclick="viewScreenshot(this)" alt="Screenshot">
                    <button class="screenshot-remove" onclick="removeScreenshotAt(this, ${i})">×</button>
                </div>
            `).join('')}
            <div class="screenshot-drop">📎 Paste (Ctrl+V)</div>
        </div>
        <input type="hidden" class="todo-priority-value" value="${priority}">
        <input type="hidden" class="todo-screenshots-data" value="${screenshotsJSON}">
        <input type="hidden" class="todo-completed-date" value="${completedDate}">
        <input type="hidden" class="todo-completed-sprint" value="${completedSprint}">
        <input type="hidden" class="todo-completed-week" value="${completedWeek}">
        <input type="hidden" class="todo-created-at" value="${createdAt}">
    `;
    
    // Insert at top for active todos, append for completed
    if (completed) {
        targetContainer.appendChild(todoItem);
    } else {
        targetContainer.insertBefore(todoItem, targetContainer.firstChild);
    }
    
    // Add paste event listener
    todoItem.addEventListener('paste', handleScreenshotPaste);
    
    // Auto-focus if new item
    if (!text) {
        const textInput = todoItem.querySelector('.todo-text');
        if (textInput) textInput.focus();
    }
    
    // Sort after adding
    if (completed) {
        sortCompletedTodosByDate();
    }
    
    updateTodosUI();
}

// Cycle priority: medium → high → low → medium
function cyclePriority(el) {
    const todoItem = el.closest('.todo-item');
    const hiddenInput = todoItem.querySelector('.todo-priority-value');
    const order = ['medium', 'high', 'low'];
    const current = hiddenInput.value || 'medium';
    const next = order[(order.indexOf(current) + 1) % order.length];
    hiddenInput.value = next;
    el.className = `todo-priority ${next}`;
    el.textContent = next;
    saveData();
}

// Update todo text
function updateTodoText(input) {
    const todoItem = input.closest('.todo-item');
    const text = input.value.trim();
    
    // Update display if needed
    if (!text) {
        input.placeholder = "Enter task...";
    }
}

// Update todo due date and display
function updateTodoDueDate(dateInput) {
    const todoItem = dateInput.closest('.todo-item');
    if (!todoItem) return;
    
    const dueDate = dateInput.value;
    const completed = todoItem.querySelector('.todo-checkbox')?.checked;
    
    // Update the display badge
    const display = todoItem.querySelector('.todo-date-display');
    if (display) {
        const icon = dueDate ? getDueDateIcon(dueDate, completed) : '📅';
        const text = dueDate ? formatDueDate(dueDate) : 'No date provided';
        const cls = dueDate ? getDueDateClass(dueDate, completed) : '';
        display.className = `todo-date-display ${cls}`;
        display.innerHTML = `${icon} ${text}`;
    }
    
    // Update item class
    todoItem.classList.remove('overdue', 'overdue-urgent', 'due-soon');
    const dueDateClass = dueDate ? getDueDateClass(dueDate, false) : '';
    if (dueDateClass) {
        todoItem.classList.add(dueDateClass);
    }
    
    sortTodosByDueDate();
    saveData();
}

// Handle todo completion with animation
function handleTodoComplete(checkbox) {
    const todoItem = checkbox.closest('.todo-item');
    const isCompleted = checkbox.checked;
    const completedDateInput = todoItem.querySelector('.todo-completed-date');
    const completedSprintInput = todoItem.querySelector('.todo-completed-sprint');
    const completedWeekInput = todoItem.querySelector('.todo-completed-week');
    
    if (isCompleted) {
        todoItem.classList.add('completed');
        // Remove all pulsating effects when completed
        todoItem.classList.remove('overdue', 'overdue-urgent', 'due-soon');
        
        // Set completed date
        const now = new Date().toISOString();
        if (completedDateInput) {
            completedDateInput.value = now;
        }
        
        // Get current sprint and week info
        const sprintInfo = getCurrentSprintInfo();
        if (completedSprintInput) {
            completedSprintInput.value = sprintInfo.sprint;
        }
        if (completedWeekInput) {
            completedWeekInput.value = sprintInfo.week;
        }
        
        // Add completed date display
        const todoContent = todoItem.querySelector('.todo-content');
        if (todoContent && !todoContent.querySelector('.completed-date')) {
            const completedDateDiv = document.createElement('div');
            completedDateDiv.className = 'completed-date';
            completedDateDiv.textContent = `✓ Completed: ${new Date(now).toLocaleDateString()} | Sprint ${sprintInfo.sprint}, Week ${sprintInfo.week}`;
            todoContent.appendChild(completedDateDiv);
        }
        
        // Move to completed section after animation
        setTimeout(() => {
            const completedList = document.getElementById('todosCompletedList');
            if (completedList) {
                completedList.appendChild(todoItem);
            }
            updateTodosUI();
            saveData();
        }, 500);
    } else {
        todoItem.classList.remove('completed');
        
        // Remove completed date
        if (completedDateInput) {
            completedDateInput.value = '';
        }
        if (completedSprintInput) {
            completedSprintInput.value = '';
        }
        if (completedWeekInput) {
            completedWeekInput.value = '';
        }
        const completedDateDiv = todoItem.querySelector('.completed-date');
        if (completedDateDiv) {
            completedDateDiv.remove();
        }
        
        // Move back to active section
        const activeContainer = document.getElementById('todosContainer');
        if (activeContainer) {
            activeContainer.appendChild(todoItem);
        }
        updateTodosUI();
        saveData();
    }
}

// Get current sprint and week info
function getCurrentSprintInfo() {
    try {
        const sprints = JSON.parse(localStorage.getItem('sprintHistory') || '[]');
        const currentDate = new Date();
        currentDate.setHours(0, 0, 0, 0);
        
        console.log('🔍 Checking sprint info for date:', currentDate.toLocaleDateString());
        console.log('📋 Available sprints:', sprints.length);
        
        for (const sprint of sprints) {
            const startDate = new Date(sprint.startDate);
            const endDate = new Date(sprint.endDate);
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(0, 0, 0, 0);
            
            console.log(`Sprint: ${sprint.sprintNumber || sprint.name}, Start: ${startDate.toLocaleDateString()}, End: ${endDate.toLocaleDateString()}`);
            
            if (currentDate >= startDate && currentDate <= endDate) {
                // Calculate week number within sprint
                const diffTime = currentDate - startDate;
                const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                const weekNumber = Math.floor(diffDays / 7) + 1;
                
                const result = {
                    sprint: sprint.sprintNumber || sprint.name || 'Unknown',
                    week: weekNumber
                };
                console.log('✅ Found current sprint:', result);
                return result;
            }
        }
        
        // If no sprint found, try to get the latest sprint
        if (sprints.length > 0) {
            const latestSprint = sprints[sprints.length - 1];
            console.log('⚠️ No current sprint found, using latest:', latestSprint);
            return {
                sprint: latestSprint.sprintNumber || latestSprint.name || 'Unknown',
                week: 1
            };
        }
    } catch (error) {
        console.error('❌ Error getting sprint info:', error);
    }
    
    console.log('❌ No sprint data available');
    return { sprint: 'Unknown', week: 1 };
}

// Remove todo with animation
function removeTodoEnhanced(button) {
    const todoItem = button.closest('.todo-item');
    if (todoItem) {
        todoItem.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            todoItem.remove();
            updateTodosUI();
            saveData();
        }, 300);
    }
}

// Update todos UI (progress, empty state, completed section)
function updateTodosUI() {
    updateTodosProgress();
    updateEmptyState();
    updateCompletedSection();
    sortTodosByDueDate();
    updateDueDateEffects();
}

// Update due date effects based on current date
function updateDueDateEffects() {
    // Get current date from datetime display
    const datetimeDisplay = document.getElementById('datetimeDisplay');
    let currentDate = new Date();
    
    if (datetimeDisplay && datetimeDisplay.textContent) {
        const dateMatch = datetimeDisplay.textContent.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
        if (dateMatch) {
            currentDate = new Date(dateMatch[1]);
        }
    }
    
    currentDate.setHours(0, 0, 0, 0);
    
    // Update all active todos
    document.querySelectorAll('#todosContainer .todo-item').forEach(item => {
        const dateInput = item.querySelector('.todo-date');
        const checkbox = item.querySelector('.todo-checkbox');
        const isCompleted = checkbox && checkbox.checked;
        
        if (!dateInput || isCompleted) {
            item.classList.remove('overdue', 'overdue-urgent', 'due-soon');
            return;
        }
        
        const dueDate = dateInput.value;
        if (!dueDate) {
            item.classList.remove('overdue', 'overdue-urgent', 'due-soon');
            return;
        }
        
        const due = new Date(dueDate);
        due.setHours(0, 0, 0, 0);
        
        const diffDays = Math.ceil((due - currentDate) / (1000 * 60 * 60 * 24));
        
        // Remove old classes
        item.classList.remove('overdue', 'overdue-urgent', 'due-soon');
        
        // Apply new classes based on due date
        if (diffDays < 0 || diffDays === 0 || diffDays === 1) {
            item.classList.add('overdue-urgent');
        } else if (diffDays === 2) {
            item.classList.add('overdue');
        } else if (diffDays === 3) {
            item.classList.add('due-soon');
        }
    });
}

// Update progress indicator
function updateTodosProgress() {
    const allTodos = document.querySelectorAll('.todo-item');
    const completedTodos = document.querySelectorAll('.todo-item.completed');
    const total = allTodos.length;
    const completed = completedTodos.length;
    
    const progressEl = document.getElementById('todosProgress');
    if (progressEl) {
        progressEl.textContent = `${completed} of ${total} completed`;
    }
}

// Update empty state visibility
function updateEmptyState() {
    const container = document.getElementById('todosContainer');
    const emptyState = document.getElementById('todosEmpty');
    const activeTodos = container ? container.querySelectorAll('.todo-item').length : 0;
    
    if (emptyState) {
        emptyState.style.display = activeTodos === 0 ? 'block' : 'none';
    }
}

// Update completed section visibility
function updateCompletedSection() {
    const completedList = document.getElementById('todosCompletedList');
    const completedSection = document.getElementById('todosCompletedSection');
    const completedCount = document.getElementById('completedCount');
    
    if (!completedList || !completedSection) return;
    
    const completed = completedList.querySelectorAll('.todo-item').length;
    
    if (completedCount) {
        completedCount.textContent = completed;
    }
    
    completedSection.style.display = completed > 0 ? 'block' : 'none';
}

// Toggle completed todos visibility
function toggleCompletedTodos() {
    const completedList = document.getElementById('todosCompletedList');
    const toggle = document.getElementById('completedToggle');
    
    if (!completedList || !toggle) return;
    
    const isExpanded = completedList.classList.contains('expanded');
    
    if (isExpanded) {
        completedList.classList.remove('expanded');
        toggle.classList.remove('expanded');
    } else {
        completedList.classList.add('expanded');
        toggle.classList.add('expanded');
    }
}

// Sort todos by due date (due soon at top)
function sortTodosByDueDate() {
    const container = document.getElementById('todosContainer');
    if (!container) return;
    
    const todos = Array.from(container.querySelectorAll('.todo-item'));
    
    todos.sort((a, b) => {
        const dateA = a.querySelector('.todo-date')?.value || '';
        const dateB = b.querySelector('.todo-date')?.value || '';
        
        if (!dateA && !dateB) {
            // Both no date - sort by creation time (newest first)
            const createdA = a.dataset.createdAt || '';
            const createdB = b.dataset.createdAt || '';
            return new Date(createdB) - new Date(createdA);
        }
        if (!dateA) return 1;
        if (!dateB) return -1;
        
        return new Date(dateA) - new Date(dateB);
    });
    
    todos.forEach(todo => container.appendChild(todo));
}

// Sort completed todos by completion date (newest first)
function sortCompletedTodosByDate() {
    const completedList = document.getElementById('todosCompletedList');
    if (!completedList) return;
    
    const todos = Array.from(completedList.querySelectorAll('.todo-item'));
    
    todos.sort((a, b) => {
        const dateA = a.querySelector('.todo-completed-date')?.value || '';
        const dateB = b.querySelector('.todo-completed-date')?.value || '';
        
        // Sort by completion date descending (newest first)
        return new Date(dateB) - new Date(dateA);
    });
    
    todos.forEach(todo => completedList.appendChild(todo));
}

// Get due date class for styling
function getDueDateClass(dueDate, completed) {
    if (!dueDate || completed) return '';
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    
    const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'overdue-urgent';   // Past due - RED FAST PULSE
    if (diffDays === 0) return 'overdue-urgent'; // Due today - RED FAST PULSE
    if (diffDays === 1) return 'overdue-urgent'; // Tomorrow - RED FAST PULSE
    if (diffDays === 2) return 'overdue';        // In 2 days - RED SLOW PULSE
    if (diffDays === 3) return 'due-soon';       // In 3 days - YELLOW
    return '';                                    // Future - NORMAL
}

// Get due date icon
function getDueDateIcon(dueDate, completed) {
    if (!dueDate || completed) return '📅';
    
    const className = getDueDateClass(dueDate, completed);
    
    if (className === 'overdue') return '⚠️';
    if (className === 'due-soon') return '⏰';
    return '📅';
}

// Format due date for display
function formatDueDate(dueDate) {
    if (!dueDate) return '';
    
    const date = new Date(dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    
    const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === -1) return 'Yesterday';
    if (diffDays < -1) return `${Math.abs(diffDays)} days overdue`;
    if (diffDays <= 7) return `In ${diffDays} days`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Load todos data (enhanced)
function loadTodosDataEnhanced(todos) {
    if (!todos || !Array.isArray(todos)) {
        updateTodosUI();
        return;
    }
    
    const container = document.getElementById('todosContainer');
    const completedList = document.getElementById('todosCompletedList');
    
    if (container) container.innerHTML = '';
    if (completedList) completedList.innerHTML = '';
    
    todos.forEach(todo => {
        // Migration: Set completed date for old completed items without date
        let completedDate = todo.completedDate || '';
        let completedSprint = todo.completedSprint || '';
        let completedWeek = todo.completedWeek || '';
        let createdAt = todo.createdAt || new Date().toISOString();
        
        if (todo.completed && !completedDate) {
            const sprintInfo = getCurrentSprintInfo();
            completedDate = new Date().toISOString();
            completedSprint = sprintInfo.sprint;
            completedWeek = sprintInfo.week;
        }
        
        addTodoItemEnhanced(
            todo.text || '',
            todo.dueDate || '',
            todo.notes || '',
            todo.completed || false,
            todo.priority || 'medium',
            todo.screenshot || '',
            completedDate,
            completedSprint,
            completedWeek,
            createdAt
        );
    });
    
    updateTodosUI();
    console.log('📥 Loaded enhanced todos:', todos);
}

// Collect todos data (enhanced)
function collectTodosDataEnhanced() {
    const todos = [];
    
    // Collect active and completed todos
    document.querySelectorAll('#todosContainer .todo-item, #todosCompletedList .todo-item').forEach(item => {
        const textInput = item.querySelector('.todo-text');
        const dateInput = item.querySelector('.todo-date');
        const notesInput = item.querySelector('.todo-textarea');
        const checkbox = item.querySelector('.todo-checkbox');
        const priorityValue = item.querySelector('.todo-priority-value')?.value || 'medium';
        const screenshotsData = item.querySelector('.todo-screenshots-data')?.value || '[]';
        const screenshots = JSON.parse(screenshotsData);
        const completedDate = item.querySelector('.todo-completed-date')?.value || '';
        const completedSprint = item.querySelector('.todo-completed-sprint')?.value || '';
        const completedWeek = item.querySelector('.todo-completed-week')?.value || '';
        const createdAt = item.querySelector('.todo-created-at')?.value || item.dataset.createdAt || new Date().toISOString();
        
        const text = textInput ? textInput.value.trim() : '';
        
        if (text) {
            todos.push({
                text: text,
                dueDate: dateInput ? dateInput.value : '',
                notes: notesInput ? notesInput.value : '',
                completed: checkbox ? checkbox.checked : false,
                priority: priorityValue,
                screenshot: screenshots,
                completedDate: completedDate,
                completedSprint: completedSprint,
                completedWeek: completedWeek,
                createdAt: createdAt
            });
        }
    });
    
    console.log('📊 Collected enhanced todos:', todos);
    return todos;
}

// Add CSS animation for slide out
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOut {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(100%);
        }
    }
    
    .todo-screenshot-area {
        margin-top: 8px;
        padding: 8px;
        background: #f8f9fa;
        border-radius: 6px;
        border: 2px dashed #dee2e6;
        transition: all 0.2s ease;
    }
    
    .todo-item:focus-within .todo-screenshot-area {
        border-color: #0052cc;
        background: #f0f4ff;
    }
    
    .screenshot-placeholder {
        min-height: 60px;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        cursor: pointer;
    }
    
    .screenshot-placeholder.has-image {
        min-height: auto;
    }
    
    .screenshot-hint {
        color: #6c757d;
        font-size: 0.85rem;
        font-style: italic;
    }
    
    .screenshot-preview {
        max-width: 100%;
        max-height: 200px;
        border-radius: 4px;
        cursor: zoom-in;
        display: block;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    
    .screenshot-remove {
        position: absolute;
        top: 4px;
        right: 4px;
        background: #dc3545;
        color: white;
        border: none;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0.9;
        transition: opacity 0.2s;
    }
    
    .screenshot-remove:hover {
        opacity: 1;
        background: #c82333;
    }
    
    .screenshot-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        cursor: zoom-out;
    }
    
    .screenshot-modal img {
        max-width: 90%;
        max-height: 90%;
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.5);
    }
    
    .completed-date {
        font-size: 0.75rem;
        color: #28a745;
        font-style: italic;
        margin-top: 4px;
        display: flex;
        align-items: center;
        gap: 4px;
    }
`;
document.head.appendChild(style);

// Handle screenshot paste
function handleScreenshotPaste(e) {
    const items = e.clipboardData?.items;
    if (!items) return;
    
    for (let item of items) {
        if (item.type.indexOf('image') !== -1) {
            e.preventDefault();
            const blob = item.getAsFile();
            const reader = new FileReader();
            
            reader.onload = (event) => {
                const todoItem = e.currentTarget?.closest('.todo-item') || e.target?.closest('.todo-item');
                if (!todoItem) return;
                
                const dataInput = todoItem.querySelector('.todo-screenshots-data');
                if (!dataInput) return;
                
                const screenshots = JSON.parse(dataInput.value || '[]');
                screenshots.push(event.target.result);
                dataInput.value = JSON.stringify(screenshots);
                
                // Add thumbnail before the drop hint
                const container = todoItem.querySelector('.todo-screenshots');
                const dropHint = container.querySelector('.screenshot-drop');
                const idx = screenshots.length - 1;
                const thumb = document.createElement('div');
                thumb.className = 'screenshot-thumb';
                thumb.innerHTML = `<img src="${event.target.result}" onclick="viewScreenshot(this)" alt="Screenshot"><button class="screenshot-remove" onclick="removeScreenshotAt(this, ${idx})">×</button>`;
                container.insertBefore(thumb, dropHint);
                saveData();
            };
            
            reader.readAsDataURL(blob);
            break;
        }
    }
}

// View screenshot in modal
function viewScreenshot(img) {
    const modal = document.createElement('div');
    modal.className = 'screenshot-modal';
    modal.innerHTML = `<img src="${img.src}" alt="Screenshot">`;
    modal.onclick = () => modal.remove();
    document.body.appendChild(modal);
}

// Remove screenshot at index
function removeScreenshotAt(button, index) {
    event.stopPropagation();
    const todoItem = button.closest('.todo-item');
    const dataInput = todoItem.querySelector('.todo-screenshots-data');
    const screenshots = JSON.parse(dataInput.value || '[]');
    screenshots.splice(index, 1);
    dataInput.value = JSON.stringify(screenshots);
    
    // Re-render thumbnails
    const container = todoItem.querySelector('.todo-screenshots');
    const dropHint = container.querySelector('.screenshot-drop');
    container.querySelectorAll('.screenshot-thumb').forEach(t => t.remove());
    screenshots.forEach((s, i) => {
        const thumb = document.createElement('div');
        thumb.className = 'screenshot-thumb';
        thumb.innerHTML = `<img src="${s}" onclick="viewScreenshot(this)" alt="Screenshot"><button class="screenshot-remove" onclick="removeScreenshotAt(this, ${i})">×</button>`;
        container.insertBefore(thumb, dropHint);
    });
    saveData();
}


// Update due date effects every minute
setInterval(() => {
    if (typeof updateDueDateEffects === 'function') {
        updateDueDateEffects();
    }
}, 60000); // Check every minute

console.log('✅ Enhanced Todos functionality loaded');
