const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database file create/connect karna
const dbPath = path.resolve(__dirname, 'tasks.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Database connection error:', err.message);
    } else {
        console.log('Connected to SQLite database.');
    }
});

// Table Schema create karna
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            category TEXT DEFAULT 'General',
            priority TEXT CHECK(priority IN ('Low', 'Medium', 'High')) NOT NULL,
            due_date TEXT NOT NULL,
            status TEXT CHECK(status IN ('Pending', 'Completed')) DEFAULT 'Pending',
            created_at TEXT DEFAULT (datetime('now', 'localtime'))
        )
    `, (err) => {
        if (err) {
            console.error('Table creation error:', err.message);
        } else {
            console.log('Tasks table ready.');
        }
    });
});

module.exports = db;
