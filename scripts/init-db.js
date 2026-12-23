import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { dbConfig, pool } from '../backend/config/database.js';

let connection;
try {
    connection = await mysql.createConnection(dbConfig);
    const sql = await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8');
    let delimiter = ';';
    let statement = '';
    for (const line of sql.split(/\r?\n/)) {
        if (line.startsWith('DELIMITER ')) {
            delimiter = line.slice(10).trim();
            continue;
        }
        statement += line + '\n';
        if (line.trimEnd().endsWith(delimiter)) {
            await connection.query(statement.trim().slice(0, -delimiter.length));
            statement = '';
        }
    }
    console.log('Base de datos biblioteca_digital preparada.');
} catch (error) {
    console.error('No se pudo inicializar la base de datos:', error.message);
    process.exitCode = 1;
} finally {
    if (connection) await connection.end();
    await pool.end();
}
