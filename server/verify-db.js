import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function verify() {
    console.log('--- Verificando Banco de Dados ---');

    const config = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: parseInt(process.env.DB_PORT || '3306'),
        multipleStatements: true
    };

    if (!config.user || !config.database) {
        console.error('Erro: DB_USER ou DB_NAME não definidos no .env');
        process.exit(1);
    }

    try {
        const connection = await mysql.createConnection(config);
        console.log('Conectado ao MySQL.');

        // 1. Garantir que as tabelas básicas existam (rodando o schema.sql que tem IF NOT EXISTS)
        const schemaPath = path.join(__dirname, 'schema.sql');
        if (fs.existsSync(schemaPath)) {
            const schema = fs.readFileSync(schemaPath, 'utf8');
            console.log('Verificando/Criando tabelas básicas...');
            await connection.query(schema);
            console.log('Tabelas básicas verificadas.');
        }

        // 2. Verificar colunas específicas (como published_at em projects)
        console.log('Verificando coluna "published_at" na tabela "projects"...');
        const [columns] = await connection.query('SHOW COLUMNS FROM projects LIKE "published_at"');
        
        if (columns.length === 0) {
            console.log('Adicionando coluna "published_at" à tabela "projects"...');
            await connection.query('ALTER TABLE projects ADD COLUMN published_at TIMESTAMP NULL AFTER is_published');
            console.log('Coluna "published_at" adicionada com sucesso.');
        } else {
            console.log('Coluna "published_at" já existe.');
        }

        await connection.end();
        console.log('--- Verificação Concluída com Sucesso ---');
        process.exit(0);
    } catch (error) {
        console.error('Erro na verificação:', error.message);
        process.exit(1);
    }
}

verify();
