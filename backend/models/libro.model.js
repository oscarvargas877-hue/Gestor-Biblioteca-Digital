import { pool } from '../config/database.js';

export async function listarLibros() {
    const [filas] = await pool.query('SELECT * FROM vw_libros ORDER BY PK_id_libro DESC');
    return filas;
}

export async function buscarLibro(id) {
    const [filas] = await pool.execute('SELECT * FROM vw_libros WHERE PK_id_libro = ?', [id]);
    return filas[0];
}

export async function registrarLibro(libro) {
    const [resultado] = await pool.execute('CALL sp_registrar_libro(?, ?, ?, ?, ?)',
        [libro.titulo, libro.autor, libro.categoria, libro.anio, libro.isbn]);
    return resultado[0][0];
}

export async function actualizarLibro(id, libro) {
    const [resultado] = await pool.execute('CALL sp_actualizar_libro(?, ?, ?, ?, ?, ?)',
        [id, libro.titulo, libro.autor, libro.categoria, libro.anio, libro.isbn]);
    return resultado[0][0];
}

export async function eliminarLibro(id) {
    await pool.execute('CALL sp_eliminar_libro(?)', [id]);
}
