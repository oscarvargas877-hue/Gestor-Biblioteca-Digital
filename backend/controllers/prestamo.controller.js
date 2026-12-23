import * as modelo from '../models/prestamo.model.js';

export async function listar(req, res) {
    res.json({ data: await modelo.listarPrestamos(req.query.historial !== 'true') });
}

export async function registrar(req, res) {
    const prestamo = await modelo.registrarPrestamo(req.body.FK_id_libro, req.body.lector);
    res.status(201).json({ data: prestamo });
}

export async function devolver(req, res) {
    const prestamo = await modelo.registrarDevolucion(req.params.id);
    res.json({ data: prestamo });
}
