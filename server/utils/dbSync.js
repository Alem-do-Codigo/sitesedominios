import mysql from 'mysql2/promise';

/**
 * Synchronizes project data from Supabase to a remote MySQL database.
 * 
 * @param {Object} supabase - The Supabase client instance.
 * @param {string} projectId - The ID of the project to sync.
 * @param {Object} remoteConfig - Connection details for the remote DB.
 */
export async function syncProjectData(supabase, projectId, remoteConfig) {
    const remoteConn = await mysql.createConnection({
        host: remoteConfig.host,
        user: remoteConfig.user,
        password: remoteConfig.password,
        database: remoteConfig.database,
        port: parseInt(remoteConfig.port || '3306'),
        connectTimeout: 15000
    });

    console.log(`Connected to remote DB: ${remoteConfig.database} at ${remoteConfig.host}`);

    try {
        const syncTables = [
            'pages',
            'posts',
            'menus',
            'templates',
            'categories',
            'products'
        ];

        // 1. Ensure tables exist on remote
        const tableSchemas = {
            pages: `CREATE TABLE IF NOT EXISTS pages (
                id VARCHAR(36) PRIMARY KEY,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                project_id VARCHAR(36) NOT NULL,
                title VARCHAR(255) NOT NULL,
                slug VARCHAR(255) NOT NULL,
                content JSON,
                is_home BOOLEAN DEFAULT FALSE,
                UNIQUE KEY unique_project_slug (project_id, slug)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
            posts: `CREATE TABLE IF NOT EXISTS posts (
                id VARCHAR(36) PRIMARY KEY,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                project_id VARCHAR(36) NOT NULL,
                title VARCHAR(255) NOT NULL,
                slug VARCHAR(255) NOT NULL,
                content JSON,
                thumbnail_url TEXT,
                published_at TIMESTAMP NULL,
                status VARCHAR(20) DEFAULT 'published',
                UNIQUE KEY unique_post_slug (project_id, slug)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
            menus: `CREATE TABLE IF NOT EXISTS menus (
                id VARCHAR(36) PRIMARY KEY,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                project_id VARCHAR(36) NOT NULL,
                title VARCHAR(255) NOT NULL,
                structure JSON,
                type VARCHAR(50) DEFAULT 'header'
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
            templates: `CREATE TABLE IF NOT EXISTS templates (
                id VARCHAR(36) PRIMARY KEY,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                project_id VARCHAR(36) NOT NULL,
                name VARCHAR(255) NOT NULL,
                type VARCHAR(50) NOT NULL,
                content JSON,
                thumbnail_url TEXT
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
            categories: `CREATE TABLE IF NOT EXISTS categories (
                id VARCHAR(36) PRIMARY KEY,
                project_id VARCHAR(36) NOT NULL,
                name VARCHAR(255) NOT NULL,
                slug VARCHAR(255) NOT NULL,
                parent_id VARCHAR(36),
                image_url TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
            products: `CREATE TABLE IF NOT EXISTS products (
                id VARCHAR(36) PRIMARY KEY,
                project_id VARCHAR(36) NOT NULL,
                title VARCHAR(255) NOT NULL,
                slug VARCHAR(255) NOT NULL,
                description TEXT,
                price DECIMAL(10,2) DEFAULT 0,
                images JSON,
                status VARCHAR(20) DEFAULT 'active',
                category_id VARCHAR(36),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
        };

        for (const [tableName, schema] of Object.entries(tableSchemas)) {
            await remoteConn.query(schema);
        }

        // 2. Sync data for each table
        for (const table of syncTables) {
            console.log(`Syncing from Supabase table: ${table}`);

            const { data: rows, error } = await supabase
                .from(table)
                .select('*')
                .eq('project_id', projectId);

            if (error) {
                console.error(`Error fetching ${table} from Supabase:`, error);
                continue;
            }

            if (!rows || rows.length === 0) {
                console.log(`No data for ${table}`);
                continue;
            }

            // Prepare for import: REPLACE INTO
            const keys = Object.keys(rows[0]);
            const columns = keys.map(k => `\`${k}\``).join(', ');
            const placeholders = keys.map(() => '?').join(', ');

            const insertQuery = `REPLACE INTO \`${table}\` (${columns}) VALUES (${placeholders})`;

            for (const row of rows) {
                const values = keys.map(key => {
                    const val = row[key];
                    if (val !== null && typeof val === 'object' && !(val instanceof Date)) {
                        return JSON.stringify(val);
                    }
                    return val;
                });

                try {
                    await remoteConn.execute(insertQuery, values);
                } catch (err) {
                    console.error(`Error syncing row in ${table}:`, err.message);
                }
            }
            console.log(`Sync completed for ${table}: ${rows.length} rows`);
        }

    } finally {
        await remoteConn.end();
    }
}
