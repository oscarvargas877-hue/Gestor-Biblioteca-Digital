import express from 'express';
import { fileURLToPath } from 'node:url';
import { pool } from './config/database.js';
import libros from './routes/libro.routes.js';
import prestamos from './routes/prestamo.routes.js';

const app = express();
const ruta = relativo => fileURLToPath(new URL(relativo, import.meta.url));

app.use(express.json());
app.use('/public', express.static(ruta('../frontend/PUBLIC/')));
app.use('/js', express.static(ruta('../frontend/VISTA/JS/')));
app.use('/schemas', express.static(ruta('./schemas/')));
app.use('/vendor/zod', express.static(ruta('../node_modules/zod/')));
app.get('/', (req, res) => res.sendFile(ruta('../frontend/VISTA/index.html')));
app.get('/health', async (req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
});
app.use('/api/libros', libros);
app.use('/api/prestamos', prestamos);
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Envía un JSON válido.' });
    }
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'Ya existe un libro con ese ISBN o un préstamo activo.' });
    }
    if (error.sqlState === '45000') {
        const mensaje = error.sqlMessage;
        return res.status(mensaje.includes('no encontrado') ? 404 : 409).json({ error: mensaje });
    }
    console.error(error.message);
    res.status(500).json({ error: 'No se pudo completar la operación. Inténtalo nuevamente.' });
});

export default app;
