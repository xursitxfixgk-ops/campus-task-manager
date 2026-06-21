// Campus Task Manager - core logic

// State Management
let tasks = [];
let currentDate = new Date();
let selectedDateFilter = null;
let currentFilter = 'all';
let currentSort = 'dueDate-asc';
let searchQuery = '';

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    // Load tasks from Local Storage
    tasks = loadTasks();
    
    // Set default tomorrow date in input
    initDateInput();
    
    // Initial Render
    updateStats();
    updateCalendarHeader();
    renderCalendar();
    renderTasks();
    
    // Setup Event Listeners
    setupFormListeners();
    setupControlsListeners();
});

// Local Storage Handlers
function loadTasks() {
    try {
        const stored = localStorage.getItem('campus-tasks');
        return stored ? JSON.parse(stored) : [];
    } catch (e) {
        console.error('로컬 스토리지를 불러오는 중 오류가 발생했습니다.', e);
        return [];
    }
}

function saveTasks() {
    try {
        localStorage.setItem('campus-tasks', JSON.stringify(tasks));
    } catch (e) {
        console.error('로컬 스토리지에 저장하는 중 오류가 발생했습니다.', e);
        showToast('데이터 저장 중 문제가 발생했습니다.', 'error');
    }
}

// Set tomorrow's date as default in task form
function initDateInput() {
    const dateInput = document.getElementById('date-input');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Format YYYY-MM-DD
    const y = tomorrow.getFullYear();
    const m = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const d = String(tomorrow.getDate()).padStart(2, '0');
    dateInput.value = `${y}-${m}-${d}`;
}

// Event Listeners for form submission
function setupFormListeners() {
    const taskForm = document.getElementById('task-form');
    const subjectInput = document.getElementById('subject-input');
    const titleInput = document.getElementById('title-input');
    const dateInput = document.getElementById('date-input');
    
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Reset validation
        clearValidation();
        
        let isValid = true;
        
        // Subject Validation
        if (!subjectInput.value.trim()) {
            showValidationError('subject', '과목명을 입력해주세요.');
            isValid = false;
        }
        
        // Title Validation
        if (!titleInput.value.trim()) {
            showValidationError('title', '과제명을 입력해주세요.');
            isValid = false;
        }
        
        // Date Validation
        if (!dateInput.value) {
            showValidationError('date', '마감일을 올바르게 선택해주세요.');
            isValid = false;
        }
        
        if (!isValid) return;
        
        // Create task object
        const newTask = {
            id: Date.now(),
            subject: subjectInput.value.trim(),
            title: titleInput.value.trim(),
            dueDate: dateInput.value,
            completed: false
        };
        
        // Push task & Save
        tasks.push(newTask);
        saveTasks();
        
        // Reset inputs (keep date as tomorrow)
        subjectInput.value = '';
        titleInput.value = '';
        initDateInput();
        
        // Success feedback
        showToast('과제가 추가되었습니다.', 'success');
        
        // Refresh views
        updateStats();
        renderCalendar();
        renderTasks();
    });
    
    // Clear validation messages when typing
    [subjectInput, titleInput, dateInput].forEach(input => {
        input.addEventListener('input', () => {
            const group = input.closest('.form-group');
            if (group.classList.contains('invalid')) {
                group.classList.remove('invalid');
            }
        });
    });
}

// Validation feedback helpers
function showValidationError(field, message) {
    const input = document.getElementById(`${field}-input`);
    const errorMsg = document.getElementById(`${field}-error`);
    const group = input.closest('.form-group');
    
    group.classList.add('invalid');
    errorMsg.textContent = message;
}

function clearValidation() {
    document.querySelectorAll('.form-group').forEach(g => g.classList.remove('invalid'));
}

// Event Listeners for Filters, Sorting, Search
function setupControlsListeners() {
    // Prev/Next month button on calendar
    document.getElementById('prev-month').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        updateCalendarHeader();
        renderCalendar();
    });
    
    document.getElementById('next-month').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        updateCalendarHeader();
        renderCalendar();
    });
    
    // Filter Tabs
    const tabs = document.querySelectorAll('.filter-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.filter;
            renderTasks();
        });
    });
    
    // Sort Dropdown
    const sortSelect = document.getElementById('sort-select');
    sortSelect.addEventListener('change', () => {
        currentSort = sortSelect.value;
        renderTasks();
    });
    
    // Search Bar
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    
    searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value;
        if (searchQuery.trim().length > 0) {
            clearSearchBtn.style.display = 'flex';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        renderTasks();
    });
    
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        renderTasks();
    });
    
    // Reset Calendar Filter Indicator Button
    const resetCalendarBtn = document.getElementById('reset-calendar-filter');
    resetCalendarBtn.addEventListener('click', () => {
        selectedDateFilter = null;
        updateFilterIndicator();
        renderCalendar();
        renderTasks();
    });
}

// Calendar Title Update
function updateCalendarHeader() {
    const titleEl = document.getElementById('calendar-title');
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    titleEl.textContent = `${year}년 ${month}월`;
}

// Custom Date Formatter helper
function formatDateStr(y, m, d) {
    const tempDate = new Date(y, m, d);
    const yearStr = tempDate.getFullYear();
    const monthStr = String(tempDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(tempDate.getDate()).padStart(2, '0');
    return `${yearStr}-${monthStr}-${dayStr}`;
}

// Calendar Grid Generator
function renderCalendar() {
    const grid = document.getElementById('calendar-days-grid');
    grid.innerHTML = '';
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // Get calendar cells layout
    const firstDayIndex = new Date(year, month, 1).getDay(); // Weekday index for 1st of month
    const lastDate = new Date(year, month + 1, 0).getDate(); // Last day of month
    const prevLastDate = new Date(year, month, 0).getDate(); // Last day of previous month
    
    const cells = [];
    
    // Days from previous month
    for (let i = firstDayIndex; i > 0; i--) {
        const dateStr = formatDateStr(year, month - 1, prevLastDate - i + 1);
        cells.push({
            day: prevLastDate - i + 1,
            isCurrentMonth: false,
            dateStr: dateStr
        });
    }
    
    // Days from current month
    for (let i = 1; i <= lastDate; i++) {
        const dateStr = formatDateStr(year, month, i);
        cells.push({
            day: i,
            isCurrentMonth: true,
            dateStr: dateStr
        });
    }
    
    // Days from next month to complete 6-row (42 cells) grid structure
    const totalCellsSoFar = cells.length;
    const remainingCells = 42 - totalCellsSoFar;
    for (let i = 1; i <= remainingCells; i++) {
        const dateStr = formatDateStr(year, month + 1, i);
        cells.push({
            day: i,
            isCurrentMonth: false,
            dateStr: dateStr
        });
    }
    
    // Today date string comparison
    const today = new Date();
    const todayStr = formatDateStr(today.getFullYear(), today.getMonth(), today.getDate());
    
    // Render cells
    cells.forEach(cell => {
        const cellEl = document.createElement('div');
        cellEl.classList.add('calendar-day-cell');
        cellEl.textContent = cell.day;
        
        if (!cell.isCurrentMonth) {
            cellEl.classList.add('empty-day');
        } else {
            // Check if today
            if (cell.dateStr === todayStr) {
                cellEl.classList.add('today');
            }
            
            // Check if selected filter date
            if (selectedDateFilter === cell.dateStr) {
                cellEl.classList.add('selected-day');
            }
            
            // Map tasks ending on this date
            const dayTasks = tasks.filter(t => t.dueDate === cell.dateStr);
            if (dayTasks.length > 0) {
                cellEl.classList.add('has-tasks');
                
                // Color dots based on priority/status
                const allCompleted = dayTasks.every(t => t.completed);
                const hasOverdue = dayTasks.some(t => {
                    if (t.completed) return false;
                    const taskDate = new Date(t.dueDate);
                    taskDate.setHours(0, 0, 0, 0);
                    const todayDate = new Date();
                    todayDate.setHours(0, 0, 0, 0);
                    return taskDate < todayDate;
                });
                
                if (allCompleted) {
                    cellEl.classList.add('has-tasks-only-completed');
                } else if (hasOverdue) {
                    cellEl.classList.add('has-tasks-overdue');
                }
            }
            
            // Click to filter by date toggle
            cellEl.addEventListener('click', () => {
                toggleCalendarFilter(cell.dateStr);
            });
        }
        
        grid.appendChild(cellEl);
    });
}

// Toggle Calendar Filter
function toggleCalendarFilter(dateStr) {
    if (selectedDateFilter === dateStr) {
        selectedDateFilter = null;
    } else {
        selectedDateFilter = dateStr;
    }
    renderCalendar();
    renderTasks();
    updateFilterIndicator();
}

// Update Selected Date Indicator
function updateFilterIndicator() {
    const indicator = document.getElementById('calendar-filter-indicator');
    const text = document.getElementById('filter-indicator-text');
    if (selectedDateFilter) {
        const [y, m, d] = selectedDateFilter.split('-');
        text.textContent = `${y}년 ${m}월 ${d}일 마감 과제 필터링 중`;
        indicator.style.display = 'flex';
    } else {
        indicator.style.display = 'none';
    }
}

// D-Day String Calculation
function getDDayString(dueDateStr, isCompleted) {
    if (isCompleted) {
        return { text: '완료', class: 'dday-completed' };
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dueDate = new Date(dueDateStr);
    dueDate.setHours(0, 0, 0, 0);
    
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        return { text: 'D-Day', class: 'dday-red' };
    } else if (diffDays === 1) {
        return { text: 'D-1', class: 'dday-warning' };
    } else if (diffDays < 0) {
        return { text: `지남 (D+${Math.abs(diffDays)})`, class: 'dday-overdue' };
    } else {
        return { text: `D-${diffDays}`, class: 'dday-normal' };
    }
}

// Sort tasks based on current settings
function sortTasks(taskList) {
    const [key, order] = currentSort.split('-');
    
    return [...taskList].sort((a, b) => {
        let valA, valB;
        
        if (key === 'dueDate') {
            valA = new Date(a.dueDate).getTime();
            valB = new Date(b.dueDate).getTime();
        } else if (key === 'subject') {
            valA = a.subject;
            valB = b.subject;
        } else if (key === 'title') {
            valA = a.title;
            valB = b.title;
        }
        
        if (typeof valA === 'string') {
            return order === 'asc' 
                ? valA.localeCompare(valB, 'ko') 
                : valB.localeCompare(valA, 'ko');
        } else {
            return order === 'asc' ? valA - valB : valB - valA;
        }
    });
}

// Safe escape for HTML values (XSS safety)
function escapeHtml(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Render Task List
function renderTasks() {
    const container = document.getElementById('tasks-list');
    
    // Apply filters
    let filtered = [...tasks];
    
    // 1. Calendar filter
    if (selectedDateFilter) {
        filtered = filtered.filter(t => t.dueDate === selectedDateFilter);
    }
    
    // 2. Completion Tab Filter
    if (currentFilter === 'pending') {
        filtered = filtered.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filtered = filtered.filter(t => t.completed);
    }
    
    // 3. Search query filter
    if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(t => 
            t.subject.toLowerCase().includes(query) || 
            t.title.toLowerCase().includes(query)
        );
    }
    
    // Apply Sort
    const sorted = sortTasks(filtered);
    
    // Update count badge
    document.getElementById('task-list-count').textContent = sorted.length;
    
    // Render list HTML
    container.innerHTML = '';
    
    if (sorted.length === 0) {
        let emptyHTML = '';
        if (searchQuery || selectedDateFilter || currentFilter !== 'all') {
            emptyHTML = `
                <div class="empty-state">
                    <div class="empty-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    </div>
                    <p>조건에 맞는 과제가 없습니다.</p>
                    <p class="sub-text">필터나 검색어를 변경해 보세요.</p>
                </div>
            `;
        } else {
            emptyHTML = `
                <div class="empty-state">
                    <div class="empty-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                    </div>
                    <p>등록된 과제가 없습니다.</p>
                    <p class="sub-text">새로운 과제를 등록하여 학기를 완벽히 관리해보세요!</p>
                </div>
            `;
        }
        container.innerHTML = emptyHTML;
        return;
    }
    
    // Render task items
    sorted.forEach(task => {
        const ddayInfo = getDDayString(task.dueDate, task.completed);
        const taskEl = document.createElement('div');
        taskEl.className = `task-item ${task.completed ? 'completed' : ''}`;
        taskEl.dataset.id = task.id;
        
        taskEl.innerHTML = `
            <div class="task-left">
                <button class="btn-toggle-complete" aria-label="${task.completed ? '미완료로 표시' : '완료로 표시'}">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                    </svg>
                </button>
                <div class="task-meta">
                    <span class="subject-badge">${escapeHtml(task.subject)}</span>
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    <div class="task-due-info">
                        <svg class="calendar-mini-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/>
                            <line x1="8" y1="2" x2="8" y2="6"/>
                            <line x1="3" y1="10" x2="21" y2="10"/>
                        </svg>
                        <span>${task.dueDate}</span>
                    </div>
                </div>
            </div>
            <div class="task-right">
                <span class="dday-badge ${ddayInfo.class}">${ddayInfo.text}</span>
                <button class="btn-delete" aria-label="과제 삭제">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        <line x1="10" y1="11" x2="10" y2="17"/>
                        <line x1="14" y1="11" x2="14" y2="17"/>
                    </svg>
                </button>
            </div>
        `;
        
        // Element specific actions bindings
        taskEl.querySelector('.btn-toggle-complete').addEventListener('click', (e) => {
            e.stopPropagation();
            toggleTaskComplete(task.id);
        });
        
        taskEl.querySelector('.btn-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteTask(task.id);
        });
        
        container.appendChild(taskEl);
    });
}

// Complete status toggle
function toggleTaskComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
        renderCalendar();
        updateStats();
        
        if (task.completed) {
            showToast(`"${task.title}" 과제를 완료했습니다! 🎉`, 'success');
        } else {
            showToast(`"${task.title}" 과제를 진행 중으로 변경했습니다.`, 'success');
        }
    }
}

// Delete task
function deleteTask(id) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex !== -1) {
        const taskTitle = tasks[taskIndex].title;
        tasks.splice(taskIndex, 1);
        saveTasks();
        
        // Reset selected date filter if no tasks remain on that day
        if (selectedDateFilter) {
            const hasRemaining = tasks.some(t => t.dueDate === selectedDateFilter);
            if (!hasRemaining) {
                selectedDateFilter = null;
                updateFilterIndicator();
            }
        }
        
        renderTasks();
        renderCalendar();
        updateStats();
        showToast(`"${taskTitle}" 과제가 삭제되었습니다.`, 'error');
    }
}

// Update Stats Dashboard
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-pending').textContent = pending;
    document.getElementById('stat-percent').textContent = `${percent}%`;
    document.getElementById('stat-progress-bar').style.width = `${percent}%`;
}

// Toast Notifications System
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '';
    if (type === 'success') {
        icon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`;
    } else {
        icon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
    }
    
    toast.innerHTML = `${icon}<span>${message}</span>`;
    container.appendChild(toast);
    
    // Auto-fadeout after 3.2 seconds
    setTimeout(() => {
        toast.classList.add('fade-out');
        toast.addEventListener('transitionend', () => {
            toast.remove();
        });
    }, 3200);
}
