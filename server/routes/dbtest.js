import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

export default async function (req, res) {
    try {
        const poolLocalHost = mysql.createPool({
            host: 'localhost',
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
        });

        const poolRemote = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
        });

        let localStatus = 'failed';
        let remoteStatus = 'failed';

        try {
            const conn1 = await poolLocalHost.getConnection();
            localStatus = 'success';
            conn1.release();
        } catch(e) { localStatus = e.message; }

        try {
            const conn2 = await poolRemote.getConnection();
            remoteStatus = 'success';
            conn2.release();
        } catch(e) { remoteStatus = e.message; }

        res.json({
            node_env: process.env.NODE_ENV,
            db_host_env: process.env.DB_HOST,
            db_pass_length: process.env.DB_PASSWORD ? process.env.DB_PASSWORD.length : 0,
            db_pass_masked: process.env.DB_PASSWORD ? process.env.DB_PASSWORD.substring(0, 3) + '***' : 'null',
            localhost_test: localStatus,
            remote_host_test: remoteStatus,
            time: new Date().toISOString()
        });
    } catch (err) {
        res.json({ error: err.message });
    }
}
