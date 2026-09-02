import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function check() {
    const config = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: parseInt(process.env.DB_PORT || '3306'),
    };

    try {
        const connection = await mysql.createConnection(config);
        console.log('Tables in database:');
        const [tables] = await connection.query('SHOW TABLES');
        console.log(JSON.stringify(tables, null, 2));

        console.log('\nColumns in projects table:');
        const [columns] = await connection.query('SHOW COLUMNS FROM projects');
        console.log(JSON.stringify(columns, null, 2));

        await connection.end();
    } catch (error) {
        console.error('Error:', error.message);
    }
}
check();
