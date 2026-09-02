import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
dotenv.config();

async function verify() {
    const config = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: parseInt(process.env.DB_PORT || '3306'),
    };

    const results = {
        tables: {},
        columns: {}
    };

    try {
        const connection = await mysql.createConnection(config);
        const [tablesRaw] = await connection.query('SHOW TABLES');
        const dbName = process.env.DB_NAME || 'intermediario';
        const tables = tablesRaw.map(row => row[`Tables_in_${dbName}`] || Object.values(row)[0]);

        const expectedTables = [
            'profiles', 'projects', 'pages', 'menus', 'templates', 'posts',
            'forms', 'submissions', 'store_settings', 'categories', 'brands',
            'products', 'product_variations', 'customers', 'orders', 'order_items', 'coupons'
        ];

        for (const table of expectedTables) {
            results.tables[table] = tables.includes(table);
        }

        const [columns] = await connection.query('SHOW COLUMNS FROM projects LIKE "published_at"');
        results.columns['projects.published_at'] = columns.length > 0;

        await connection.end();
        fs.writeFileSync('server/verify-results.json', JSON.stringify(results, null, 2));
        console.log('Results written to server/verify-results.json');
    } catch (error) {
        console.error('Erro:', error.message);
    }
}
verify();
