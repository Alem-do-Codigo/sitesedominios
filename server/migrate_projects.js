const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

console.log('Connecting to database:', dbPath);

db.run("ALTER TABLE projects ADD COLUMN published_at TIMESTAMP NULL", (err) => {
    if (err) {
        if (err.message.includes('duplicate column name')) {
            console.log('Column published_at already exists.');
        } else {
            console.error('Error adding column:', err.message);
        }
    } else {
        console.log('Successfully added published_at column to projects table.');
    }
    db.close();
});
