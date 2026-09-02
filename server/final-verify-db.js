import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function verify() {
    const config = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: parseInt(process.env.DB_PORT || '3306'),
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

        console.log('--- Verificação de Tabelas ---');
        for (const table of expectedTables) {
            if (tables.includes(table)) {
                console.log(`[OK] Tabela: ${table}`);
            } else {
                console.log(`[!!] FALTANDO Tabela: ${table}`);
            }
        }

        console.log('\n--- Verificação de Colunas Específicas ---');
        const [columns] = await connection.query('SHOW COLUMNS FROM projects LIKE "published_at"');
        if (columns.length > 0) {
            console.log('[OK] Coluna projects.published_at existe.');
        } else {
            console.log('[!!] FALTANDO Coluna projects.published_at.');
        }

        await connection.end();
    } catch (error) {
        console.error('Erro:', error.message);
    }
}
verify();
