const API_URL = 'http://localhost:3000/api';
let allTasks = [];

// DOM Elements
const taskForm = document.getElementById('taskForm');
const taskTableBody = document.getElementById('taskTableBody');
const alertBox = document.getElementById('alertBox');
const searchInput = document.getElementById('searchInput');
const filterStatus = document.getElementById('filterStatus');
const filterPriority = document.getElementById('filterPriority');

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    fetchTasks();
    fetchStatistics();
});

// Show Notification
function showAlert(message, type = 'success') {
    alertBox.textContent = message;
    alertBox.className = `alert ${type}`;
    setTimeout(() => {
        alertBox.classList.add('hidden');
    }, 3500);
}

// 1. Fetch All Tasks
async function fetchTasks() {
    try {
        const res = await fetch(`${API_URL}/tasks`);
        const result = await res.json();
        allTasks = result.data || [];
        renderTasks(allTasks);
    } catch (err) {
        showAlert('Failed to load tasks from server.', 'error');
    }
}

// 2. Fetch Dashboard Statistics
async function fetchStatistics() {
    try {
        const res = await fetch(`${API_URL}/statistics`);
        const stats = await res.json();
        document.getElementById('statTotal').textContent = stats.total;
        document.getElementById('statPending').textContent = stats.pending;
        document.getElementById('statCompleted').textContent = stats.completed;
        document.getElementById('statOverdue').textContent = stats.overdue;
        document.getElementById('statToday').textContent = stats.dueToday;
    } catch (err) {
        console.error('Error fetching statistics:', err);
    }
}

// 3. Render Tasks in Table
function renderTasks(tasks) {
    taskTableBody.innerHTML = '';
    if (tasks.length === 0) {
        taskTableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No tasks found.</td></tr>`;
        return;
    }

    tasks.forEach(task => {
        const tr = document.createElement('tr');
        if (task.is_overdue) tr.classList.add('overdue-row');
        if (task.status === 'Completed') tr.classList.add('completed-row');

        tr.innerHTML = `
            <td>
                <strong>${task.title}</strong>
                <div style="font-size: 0.85rem; color: #555;">${task.description || ''}</div>
            </td>
            <td>${task.category}</td>
            <td><span class="badge badge-${task.priority}">${task.priority}</span></td>
            <td>${task.due_date} ${task.is_overdue ? '⚠️' : ''}</td>
            <td>${task.status}</td>
            <td>
                ${task.status === 'Pending' ? `<button class="btn-success" onclick="markCompleted(${task.id})">✓ Done</button>` : ''}
                <button class="btn-warning" onclick="editTask(${task.id})">Edit</button>
                <button class="btn-danger" onclick="deleteTask(${task.id})">Delete</button>
            </td>
        `;
        taskTableBody.appendChild(tr);
    });
}

// 4. Add or Update Task (Form Submit)
taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('taskId').value;
    const taskData = {
        title: document.getElementById('title').value.trim(),
        description: document.getElementById('description').value.trim(),
        category: document.getElementById('category').value,
        priority: document.getElementById('priority').value,
        due_date: document.getElementById('due_date').value,
        status: document.getElementById('status').value
    };

    try {
        const method = id ? 'PUT' : 'POST';
        const url = id ? `${API_URL}/tasks/${id}` : `${API_URL}/tasks`;

        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(taskData)
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Operation failed');

        showAlert(id ? 'Task updated successfully!' : 'Task added successfully!');
        resetForm();
        fetchTasks();
        fetchStatistics();
    } catch (err) {
        showAlert(err.message, 'error');
    }
});

// 5. Mark Task as Completed
async function markCompleted(id) {
    const task = allTasks.find(t => t.id === id);
    if (!task) return;

    try {
        const res = await fetch(`${API_URL}/tasks/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...task, status: 'Completed' })
        });
        if (!res.ok) throw new Error('Failed to update status');

        showAlert('Task marked as completed!');
        fetchTasks();
        fetchStatistics();
    } catch (err) {
        showAlert(err.message, 'error');
    }
}

// 6. Populate Form for Editing
function editTask(id) {
    const task = allTasks.find(t => t.id === id);
    if (!task) return;

    document.getElementById('taskId').value = task.id;
    document.getElementById('title').value = task.title;
    document.getElementById('description').value = task.description;
    document.getElementById('category').value = task.category;
    document.getElementById('priority').value = task.priority;
    document.getElementById('due_date').value = task.due_date;
    document.getElementById('status').value = task.status;

    document.getElementById('formTitle').textContent = 'Edit Task';
    document.getElementById('submitBtn').textContent = 'Update Task';
    document.getElementById('cancelEditBtn').classList.remove('hidden');
}

document.getElementById('cancelEditBtn').addEventListener('click', resetForm);

function resetForm() {
    taskForm.reset();
    document.getElementById('taskId').value = '';
    document.getElementById('formTitle').textContent = 'Add New Task';
    document.getElementById('submitBtn').textContent = 'Save Task';
    document.getElementById('cancelEditBtn').classList.add('hidden');
}

// 7. Delete Task
async function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
        const res = await fetch(`${API_URL}/tasks/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete task');

        showAlert('Task deleted!');
        fetchTasks();
        fetchStatistics();
    } catch (err) {
        showAlert(err.message, 'error');
    }
}

// 8. Real-time Search & Filtering
function applyFilters() {
    const searchTerm = searchInput.value.toLowerCase();
    const statusVal = filterStatus.value;
    const priorityVal = filterPriority.value;

    const filtered = allTasks.filter(task => {
        const matchesSearch = task.title.toLowerCase().includes(searchTerm) || 
                              (task.description && task.description.toLowerCase().includes(searchTerm));
        const matchesPriority = priorityVal === 'All' || task.priority === priorityVal;
        
        let matchesStatus = true;
        if (statusVal === 'Overdue') {
            matchesStatus = task.is_overdue === true;
        } else if (statusVal !== 'All') {
            matchesStatus = task.status === statusVal;
        }

        return matchesSearch && matchesPriority && matchesStatus;
    });

    renderTasks(filtered);
}

searchInput.addEventListener('input', applyFilters);
filterStatus.addEventListener('change', applyFilters);
filterPriority.addEventListener('change', applyFilters);

// 9. Bonus: Export Tasks as CSV
document.getElementById('exportCsvBtn').addEventListener('click', () => {
    if (allTasks.length === 0) return showAlert('No tasks to export.', 'error');

    const headers = ['ID,Title,Description,Category,Priority,Due Date,Status,Overdue'];
    const rows = allTasks.map(t => 
        `${t.id},"${t.title}","${t.description || ''}",${t.category},${t.priority},${t.due_date},${t.status},${t.is_overdue}`
    );

    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'tasks_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});
