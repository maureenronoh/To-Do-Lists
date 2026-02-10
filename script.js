const taskInput = document.getElementById('taskInput');
const dueDateInput = document.getElementById('dueDateInput');
const prioritySelect = document.getElementById('prioritySelect');
const categoryInput = document.getElementById('categoryInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const searchInput = document.getElementById('searchInput');
const filterBtns = document.querySelectorAll('.filter-btn');
const taskCount = document.getElementById('taskCount');
const clearCompleted = document.getElementById('clearCompleted');
const darkModeToggle = document.getElementById('darkModeToggle');

let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let searchQuery = '';
let draggedIndex = null;

// Dark mode
const darkMode = localStorage.getItem('darkMode') === 'true';
if (darkMode) {
    document.body.classList.add('dark-mode');
    darkModeToggle.textContent = '☀️';
}

darkModeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDark);
    darkModeToggle.textContent = isDark ? '☀️' : '🌙';
});

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function updateTaskCount() {
    const activeTasks = tasks.filter(task => !task.completed).length;
    taskCount.textContent = `${activeTasks} task${activeTasks !== 1 ? 's' : ''} left`;
}

function isOverdue(dueDate) {
    if (!dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    return due < today;
}

function filterTasks() {
    let filtered = tasks;
    
    // Apply filter
    if (currentFilter === 'active') {
        filtered = filtered.filter(task => !task.completed);
    } else if (currentFilter === 'completed') {
        filtered = filtered.filter(task => task.completed);
    }
    
    // Apply search
    if (searchQuery) {
        filtered = filtered.filter(task => 
            task.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (task.category && task.category.toLowerCase().includes(searchQuery.toLowerCase()))
        );
    }
    
    return filtered;
}

function renderTasks() {
    taskList.innerHTML = '';
    const filtered = filterTasks();
    
    filtered.forEach((task, filteredIndex) => {
        const actualIndex = tasks.indexOf(task);
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''} priority-${task.priority || 'medium'}`;
        li.draggable = true;
        li.dataset.index = actualIndex;
        
        const overdueClass = task.dueDate && isOverdue(task.dueDate) && !task.completed ? 'overdue' : '';
        
        li.innerHTML = `
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} 
                   aria-label="Mark task as ${task.completed ? 'incomplete' : 'complete'}">
            <div class="task-content">
                <span class="task-text">${task.text}</span>
                <input type="text" class="task-edit-input" value="${task.text}">
                <div class="task-meta">
                    ${task.category ? `<span class="task-category">${task.category}</span>` : ''}
                    ${task.dueDate ? `<span class="task-due-date ${overdueClass}">📅 ${task.dueDate}</span>` : ''}
                </div>
            </div>
            <div class="task-actions">
                <button class="edit-btn" aria-label="Edit task">Edit</button>
                <button class="delete-btn" aria-label="Delete task">Delete</button>
            </div>
        `;
        
        // Checkbox
        const checkbox = li.querySelector('.task-checkbox');
        checkbox.addEventListener('change', () => toggleTask(actualIndex));
        
        // Edit
        const editBtn = li.querySelector('.edit-btn');
        const taskText = li.querySelector('.task-text');
        const editInput = li.querySelector('.task-edit-input');
        
        editBtn.addEventListener('click', () => {
            if (editInput.classList.contains('active')) {
                // Save
                const newText = editInput.value.trim();
                if (newText) {
                    tasks[actualIndex].text = newText;
                    saveTasks();
                    renderTasks();
                }
            } else {
                // Edit mode
                taskText.classList.add('editing');
                editInput.classList.add('active');
                editInput.focus();
                editBtn.textContent = 'Save';
            }
        });
        
        editInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                editBtn.click();
            }
        });
        
        // Delete
        const deleteBtn = li.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', () => deleteTask(actualIndex));
        
        // Drag and drop
        li.addEventListener('dragstart', (e) => {
            draggedIndex = actualIndex;
            li.classList.add('dragging');
        });
        
        li.addEventListener('dragend', () => {
            li.classList.remove('dragging');
        });
        
        li.addEventListener('dragover', (e) => {
            e.preventDefault();
        });
        
        li.addEventListener('drop', (e) => {
            e.preventDefault();
            const dropIndex = actualIndex;
            if (draggedIndex !== null && draggedIndex !== dropIndex) {
                const draggedTask = tasks[draggedIndex];
                tasks.splice(draggedIndex, 1);
                const newIndex = draggedIndex < dropIndex ? dropIndex - 1 : dropIndex;
                tasks.splice(newIndex, 0, draggedTask);
                saveTasks();
                renderTasks();
            }
        });
        
        taskList.appendChild(li);
    });
    
    updateTaskCount();
}

function addTask() {
    const text = taskInput.value.trim();
    if (text === '') return;
    
    const task = {
        text,
        completed: false,
        priority: prioritySelect.value,
        dueDate: dueDateInput.value || null,
        category: categoryInput.value.trim() || null,
        createdAt: new Date().toISOString()
    };
    
    tasks.push(task);
    taskInput.value = '';
    dueDateInput.value = '';
    prioritySelect.value = 'medium';
    categoryInput.value = '';
    saveTasks();
    renderTasks();
}

function toggleTask(index) {
    tasks[index].completed = !tasks[index].completed;
    saveTasks();
    renderTasks();
}

function deleteTask(index) {
    tasks.splice(index, 1);
    saveTasks();
    renderTasks();
}

// Event listeners
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

// Filter buttons
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTasks();
    });
});

// Search
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderTasks();
});

// Clear completed
clearCompleted.addEventListener('click', () => {
    tasks = tasks.filter(task => !task.completed);
    saveTasks();
    renderTasks();
});

renderTasks();
