import app from './app.js';
import { pool } from './config/database.js';

const port = Number(process.env.PORT || 4000);
try {
    await pool.query('SELECT 1 FROM libros LIMIT 1');
    app.listen(port, '127.0.0.1', () => {
        console.log('Biblioteca Digital disponible en http://localhost:' + port);
    });
} catch (error) {
    console.error('No se pudo conectar a MySQL. Revisa .env y ejecuta npm run db:init.');
    console.error(error.message);
    await pool.end();
    process.exitCode = 1;
}
