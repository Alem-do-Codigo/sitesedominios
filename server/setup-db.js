import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function setup() {
    console.log('--- Database Setup Started ---');

    const config = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: parseInt(process.env.DB_PORT || '3306'),
        multipleStatements: true
    };

    const adminEmail = process.env.INITIAL_ADMIN_EMAIL;
    const adminPass = process.env.INITIAL_ADMIN_PASSWORD;

    if (!config.user || !config.database || !adminEmail || !adminPass) {
        console.error('Error: DB_USER, DB_NAME, INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be set.');
        process.exit(1);
    }

    try {
        const connection = await mysql.createConnection(config);
        console.log('Connected to MySQL.');

        // 1. Execute Schema
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');

        console.log('Applying schema...');
        await connection.query(schema);
        console.log('Schema applied successfully.');

        // 2. Create Initial Admin
        const hashedPassword = await bcrypt.hash(adminPass, 10);
        const adminId = '00000000-0000-4000-8000-000000000000'; // Fixed UUID for initial admin

        const [existing] = await connection.query('SELECT id FROM profiles WHERE email = ?', [adminEmail]);

        if (existing.length === 0) {
            console.log('Creating admin user...');
            await connection.query(
                'INSERT INTO profiles (id, full_name, email, password_hash, access_level, plan_type) VALUES (?, ?, ?, ?, ?, ?)',
                [adminId, 'Administrador', adminEmail, hashedPassword, 'admin', 'agency']
            );
            console.log('Admin user created.');
        } else {
            console.log('Admin user already exists.');
        }

        await connection.end();
        console.log('--- Setup Completed Successfully ---');
        process.exit(0);

    } catch (error) {
        console.error('Setup Error:', error.message || error);
        if (error.code === 'ECONNREFUSED') {
            console.error('\nDICA: Se você está rodando isso no seu computador local, ele não vai conseguir conectar ao banco da Hostinger usando "localhost".');
            console.error('Este comando deve ser executado no Console/Terminal dentro do painel da Hostinger.');
        }
        process.exit(1);
    }
}

setup();
