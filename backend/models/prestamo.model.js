import { pool } from '../config/database.js';

export async function listarPrestamos(activos = true) {
    const consulta = activos
        ? 'SELECT * FROM vw_prestamos_activos ORDER BY fecha_prestamo DESC, PK_id_prestamo DESC'
        : 'SELECT * FROM vw_prestamos ORDER BY fecha_prestamo DESC, PK_id_prestamo DESC';
    const [filas] = await pool.query(consulta);
    return filas;
}

export async function registrarPrestamo(idLibro, lector) {
    const [resultado] = await pool.execute('CALL sp_registrar_prestamo(?, ?)', [idLibro, lector]);
    return resultado[0][0];
}

export async function registrarDevolucion(id) {
    const [resultado] = await pool.execute('CALL sp_registrar_devolucion(?)', [id]);
    return resultado[0][0];
}
