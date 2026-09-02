import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import os from 'os';
dotenv.config();

const isLinux = os.platform() !== 'win32';
const defaultHost = process.env.DB_HOST || 'localhost';
// Suporte da Hostinger informou que acessos Node.js -> MySQL na mesma conta
// DEVEM ser feitos via 127.0.0.1 (localhost) para evitar o bloqueio de loopback do firewall
const dbHost = isLinux ? '127.0.0.1' : defaultHost;

const pool = mysql.createPool({
    host: dbHost,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'intermediario',
    port: parseInt(process.env.DB_PORT || '3306'),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
});

// Test connection on startup
pool.getConnection()
    .then(conn => {
        console.log('✅ MySQL connected successfully');
        conn.release();
    })
    .catch(err => {
        console.error('❌ MySQL connection failed:', err.message);
    });

export default pool;
