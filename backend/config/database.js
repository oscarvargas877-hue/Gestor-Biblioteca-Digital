import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export const dbConfig = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    charset: 'utf8mb4',
    dateStrings: true
};

export const pool = mysql.createPool({
    ...dbConfig,
    database: 'biblioteca_digital',
    waitForConnections: true,
    connectionLimit: 5
});
