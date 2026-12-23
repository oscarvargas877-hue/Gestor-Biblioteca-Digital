import * as modelo from '../models/libro.model.js';

export async function listar(req, res) {
    res.json({ data: await modelo.listarLibros() });
}

export async function consultar(req, res) {
    const libro = await modelo.buscarLibro(req.params.id);
    if (!libro) return res.status(404).json({ error: 'Libro no encontrado' });
    res.json({ data: libro });
}

export async function registrar(req, res) {
    const libro = await modelo.registrarLibro(req.body);
    res.location('/api/libros/' + libro.PK_id_libro).status(201).json({ data: libro });
}

export async function actualizar(req, res) {
    const libro = await modelo.actualizarLibro(req.params.id, req.body);
    if (!libro) return res.status(404).json({ error: 'Libro no encontrado' });
    res.json({ data: libro });
}

export async function eliminar(req, res) {
    await modelo.eliminarLibro(req.params.id);
    res.status(204).end();
}
