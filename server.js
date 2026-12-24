const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json()); // JSON data parse karne ke liye
app.use(express.static(path.join(__dirname, 'public'))); // Frontend files serve karne ke liye

// Helper Function: Check if a task is overdue
function checkOverdue(task) {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const isOverdue = task.status === 'Pending' && task.due_date < today;
    return { ...task, is_overdue: isOverdue };
}

// 1. GET /api/tasks - Retrieve all tasks (Sorted by deadline - Bonus)
app.get('/api/tasks', (req, res) => {
    const sql = `SELECT * FROM tasks ORDER BY due_date ASC`;
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        const tasksWithOverdue = rows.map(checkOverdue);
        res.json({ message: 'Success', data: tasksWithOverdue });
    });
});

// 2. GET /api/tasks/:id - Retrieve a specific task
app.get('/api/tasks/:id', (req, res) => {
    const sql = `SELECT * FROM tasks WHERE id = ?`;
    db.get(sql, [req.params.id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            return res.status(404).json({ error: 'Task not found' });
        }
        res.json({ message: 'Success', data: checkOverdue(row) });
    });
});

// 3. POST /api/tasks - Create a new task
app.post('/api/tasks', (req, res) => {
    const { title, description, category, priority, due_date, status } = req.body;

    // Validation
    if (!title || !priority || !due_date) {
        return res.status(400).json({ error: 'Title, Priority, and Due Date are required.' });
    }

    const sql = `INSERT INTO tasks (title, description, category, priority, due_date, status) VALUES (?, ?, ?, ?, ?, ?)`;
    const params = [title, description || '', category || 'General', priority, due_date, status || 'Pending'];

    db.run(sql, params, function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({
            message: 'Task created successfully',
            data: { id: this.lastID, ...req.body }
        });
    });
});

// 4. PUT /api/tasks/:id - Update a task
app.put('/api/tasks/:id', (req, res) => {
    const { title, description, category, priority, due_date, status } = req.body;

    if (!title || !priority || !due_date || !status) {
        return res.status(400).json({ error: 'All required fields must be provided.' });
    }

    const sql = `
        UPDATE tasks 
        SET title = ?, description = ?, category = ?, priority = ?, due_date = ?, status = ?
        WHERE id = ?
    `;
    const params = [title, description, category || 'General', priority, due_date, status, req.params.id];

    db.run(sql, params, function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }
        res.json({ message: 'Task updated successfully' });
    });
});

// 5. DELETE /api/tasks/:id - Delete a task
app.delete('/api/tasks/:id', (req, res) => {
    const sql = `DELETE FROM tasks WHERE id = ?`;
    db.run(sql, [req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }
        res.json({ message: 'Task deleted successfully' });
    });
});

// 6. GET /api/statistics - Retrieve dashboard statistics
app.get('/api/statistics', (req, res) => {
    const sql = `SELECT * FROM tasks`;
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        const today = new Date().toISOString().split('T')[0];
        
        const total = rows.length;
        const completed = rows.filter(t => t.status === 'Completed').length;
        const pending = rows.filter(t => t.status === 'Pending').length;
        const overdue = rows.filter(t => t.status === 'Pending' && t.due_date < today).length;
        const dueToday = rows.filter(t => t.status === 'Pending' && t.due_date === today).length;

        res.json({
            total,
            pending,
            completed,
            overdue,
            dueToday
        });
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong on the server!' });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
